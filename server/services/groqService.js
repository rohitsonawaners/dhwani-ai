import { env } from '../config/env.js';
import { GroqApiError, mapGroqHttpError, mapGroqNetworkError } from '../utils/groqErrors.js';

const NON_CHAT_MODEL_PATTERN = /(whisper|guard|tts|playai|orpheus|embed|distil-whisper|audio)/i;

function createTimeoutController(externalSignal, timeoutMs) {
  const controller = new AbortController();
  let timedOut = false;

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  const cleanup = () => {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  };

  return {
    signal: controller.signal,
    didTimeout: () => timedOut,
    cleanup,
  };
}

function normalizeModels(payload) {
  const items = Array.isArray(payload?.data) ? payload.data : [];
  const mapped = items
    .filter((item) => item && typeof item.id === 'string' && item.id.trim() && item.active !== false)
    .map((item) => ({
      id: item.id.trim(),
      ownedBy: typeof item.owned_by === 'string' ? item.owned_by : 'groq',
      created: typeof item.created === 'number' ? item.created : null,
    }));

  const chatCapable = mapped.filter((m) => !NON_CHAT_MODEL_PATTERN.test(m.id));
  const selected = chatCapable.length > 0 ? chatCapable : mapped;

  // Prefer llama-3.3-70b-versatile or qwen models near the top if present
  selected.sort((a, b) => a.id.localeCompare(b.id));
  return selected;
}

/**
 * Validates the user's Groq API key and retrieves active chat models from GET /openai/v1/models.
 */
export async function fetchGroqModels(apiKey, options = {}) {
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const baseUrl = (options.baseUrl || env.groqBaseUrl).replace(/\/+$/, '');
  const timeoutMs = options.timeoutMs || Math.min(env.groqTimeoutMs, 20_000);
  const { signal, didTimeout, cleanup } = createTimeoutController(options.signal, timeoutMs);

  try {
    const response = await fetchImpl(`${baseUrl}/models`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: 'application/json',
      },
      signal,
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      throw new GroqApiError(mapGroqHttpError(response.status, errorText, apiKey));
    }

    const data = await response.json();
    return normalizeModels(data);
  } catch (err) {
    if (err instanceof GroqApiError) throw err;
    if (err?.name === 'AbortError' && !didTimeout()) throw err;
    throw new GroqApiError(mapGroqNetworkError(err, didTimeout()));
  } finally {
    cleanup();
  }
}

/**
 * Calls POST /openai/v1/chat/completions in either streaming or non-streaming mode.
 */
export async function callGroqChatCompletions({
  apiKey,
  model,
  messages,
  stream = true,
  signal: externalSignal,
  fetchImpl = globalThis.fetch,
  baseUrl = env.groqBaseUrl,
  timeoutMs = env.groqTimeoutMs,
}) {
  const cleanBase = baseUrl.replace(/\/+$/, '');
  const { signal, didTimeout, cleanup } = createTimeoutController(externalSignal, timeoutMs);

  try {
    const response = await fetchImpl(`${cleanBase}/chat/completions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        Accept: stream ? 'text/event-stream' : 'application/json',
      },
      body: JSON.stringify({
        model,
        messages,
        stream,
      }),
      signal,
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => '');
      cleanup();
      throw new GroqApiError(mapGroqHttpError(response.status, errorText, apiKey));
    }

    return { response, cleanup };
  } catch (err) {
    cleanup();
    if (err instanceof GroqApiError) throw err;
    if (err?.name === 'AbortError' && !didTimeout()) throw err;
    throw new GroqApiError(mapGroqNetworkError(err, didTimeout()));
  }
}

/**
 * Parses SSE byte chunks from Groq chat completions and invokes onToken(text) per delta.
 */
export async function consumeGroqSseStream(response, onToken) {
  if (!response.body) {
    throw new GroqApiError({
      status: 502,
      code: 'EMPTY_STREAM',
      message: 'Received an empty response stream from Groq API.',
    });
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let fullText = '';

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() ?? '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;

        const payload = trimmed.slice(5).trim();
        if (!payload || payload === '[DONE]') continue;

        try {
          const parsed = JSON.parse(payload);
          const delta = parsed?.choices?.[0]?.delta?.content;
          if (typeof delta === 'string' && delta.length > 0) {
            fullText += delta;
            onToken(delta);
          }
        } catch {
          // Ignore malformed keepalive/comment frames safely
        }
      }
    }
  } finally {
    reader.releaseLock?.();
  }

  return fullText;
}
