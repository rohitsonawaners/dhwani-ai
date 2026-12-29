const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

export function buildApiUrl(path) {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${normalized}`;
}

export async function fetchHealth(signal) {
  const response = await fetch(buildApiUrl('/api/health'), {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });

  if (!response.ok) {
    throw new Error(`Health check failed with status ${response.status}`);
  }

  return response.json();
}

export async function validateGroqKey(apiKey, signal) {
  const response = await fetch(buildApiUrl('/api/groq/validate'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'X-API-Key': apiKey,
    },
    signal,
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const error = new Error(payload?.error || `Validation failed with status ${response.status}`);
    error.status = response.status;
    error.code = payload?.code || 'VALIDATION_FAILED';
    throw error;
  }

  return payload;
}

/**
 * Parses a single SSE event block ("event: name\ndata: json").
 */
export function parseSseBlock(block) {
  const lines = block.split(/\r?\n/);
  let event = 'message';
  const dataLines = [];

  for (const line of lines) {
    if (line.startsWith('event:')) {
      event = line.slice(6).trim();
    } else if (line.startsWith('data:')) {
      dataLines.push(line.slice(5).trim());
    }
  }

  if (dataLines.length === 0) return null;
  const raw = dataLines.join('\n');
  try {
    return { event, data: JSON.parse(raw) };
  } catch {
    return { event, data: { raw } };
  }
}

export async function streamChatRequest({
  apiKey,
  model,
  message,
  history,
  userName,
  signal,
  onMeta,
  onToken,
  onDone,
}) {
  const response = await fetch(buildApiUrl('/api/chat'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
      'X-API-Key': apiKey,
    },
    body: JSON.stringify({ message, history, userName, model, stream: true }),
    signal,
  });

  if (!response.ok) {
    let payload = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
    const error = new Error(payload?.error || `Request failed with status ${response.status}`);
    error.status = response.status;
    error.code = payload?.code || 'REQUEST_FAILED';
    throw error;
  }

  if (!response.body) {
    throw new Error('Empty stream received from server.');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let finalResult = null;

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const blocks = buffer.split(/\r?\n\r?\n/);
      buffer = blocks.pop() ?? '';

      for (const block of blocks) {
        const parsed = parseSseBlock(block);
        if (!parsed) continue;

        if (parsed.event === 'meta') {
          onMeta?.(parsed.data);
        } else if (parsed.event === 'token') {
          onToken?.(parsed.data?.content || '');
        } else if (parsed.event === 'done') {
          finalResult = parsed.data;
          onDone?.(parsed.data);
        } else if (parsed.event === 'error') {
          const err = new Error(parsed.data?.error || 'Stream error.');
          err.code = parsed.data?.code || 'STREAM_ERROR';
          throw err;
        }
      }
    }
  } finally {
    reader.releaseLock?.();
  }

  return finalResult;
}
