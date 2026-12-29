import { detectLanguage, resolveResponseLanguage } from '../utils/languageDetect.js';
import { detectEmotion } from '../utils/emotionDetect.js';
import { buildMessages } from '../utils/promptBuilder.js';
import { buildDistressResponse, isDistressOrSelfHarm } from '../utils/safetySupport.js';
import {
  callGroqChatCompletions,
  consumeGroqSseStream,
  fetchGroqModels,
} from '../services/groqService.js';
import { GroqApiError } from '../utils/groqErrors.js';

function sendSseEvent(res, event, data) {
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

function pickDefaultModel(models) {
  if (!Array.isArray(models) || models.length === 0) return '';
  const preferred = models.find((m) => /qwen3|llama-3\.3-70b/i.test(m.id));
  return preferred?.id || models[0].id;
}

export function createGroqHandlers(dependencies = {}) {
  const getFetch = () => dependencies.fetchImpl || globalThis.fetch;

  async function validateKey(req, res) {
    try {
      const models = await fetchGroqModels(req.groqApiKey, {
        fetchImpl: getFetch(),
      });
      return res.status(200).json({
        connected: true,
        provider: 'groq',
        models,
        defaultModel: pickDefaultModel(models),
      });
    } catch (err) {
      if (err instanceof GroqApiError) {
        return res.status(err.status).json({
          connected: false,
          error: err.message,
          code: err.code,
        });
      }
      return res.status(502).json({
        connected: false,
        error: 'Unable to validate Groq API key right now.',
        code: 'UPSTREAM_UNAVAILABLE',
      });
    }
  }

  async function listModels(req, res) {
    try {
      const models = await fetchGroqModels(req.groqApiKey, {
        fetchImpl: getFetch(),
      });
      return res.status(200).json({ models });
    } catch (err) {
      if (err instanceof GroqApiError) {
        return res.status(err.status).json({ error: err.message, code: err.code });
      }
      return res.status(502).json({
        error: 'Unable to load available Groq models.',
        code: 'UPSTREAM_UNAVAILABLE',
      });
    }
  }

  async function postChat(req, res) {
    const { message, history, userName, model, stream } = req.validatedChat;

    if (!model) {
      return res.status(400).json({
        error: 'Please select an available Groq model before sending a message.',
        code: 'MISSING_MODEL',
      });
    }

    const userLang = detectLanguage(message);
    const wantsStream = stream && (req.get('accept') || '').includes('text/event-stream');

    // Immediate compassionate crisis-support response for distress/self-harm messages
    if (isDistressOrSelfHarm(message)) {
      const support = buildDistressResponse(message);
      if (!wantsStream) {
        return res.status(200).json({
          dialogue: support.dialogue,
          emotion: support.emotion,
          language: support.language,
          safety: support.safety,
          model,
        });
      }
      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders?.();
      sendSseEvent(res, 'meta', { language: support.language, model, safety: support.safety });
      sendSseEvent(res, 'token', { content: support.dialogue });
      sendSseEvent(res, 'done', {
        content: support.dialogue,
        language: support.language,
        emotion: support.emotion,
        safety: support.safety,
        model,
      });
      res.end();
      return undefined;
    }

    const messages = buildMessages({ message, history, userLang, userName });

    const abortController = new AbortController();
    let clientClosed = false;
    req.on('close', () => {
      if (!res.writableEnded) {
        clientClosed = true;
        abortController.abort();
      }
    });

    try {
      const { response, cleanup } = await callGroqChatCompletions({
        apiKey: req.groqApiKey,
        model,
        messages,
        stream: wantsStream,
        signal: abortController.signal,
        fetchImpl: getFetch(),
      });

      if (!wantsStream) {
        try {
          const data = await response.json();
          const dialogue = data?.choices?.[0]?.message?.content?.trim() || '';
          if (!dialogue) {
            return res.status(502).json({
              error: 'Groq returned an empty response. Please try again.',
              code: 'EMPTY_RESPONSE',
            });
          }
          const language = resolveResponseLanguage(dialogue, userLang);
          const emotion = detectEmotion(dialogue);
          return res.status(200).json({
            dialogue,
            emotion,
            language,
            model,
          });
        } finally {
          cleanup();
        }
      }

      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders?.();

      sendSseEvent(res, 'meta', { language: userLang, model });

      try {
        const fullText = await consumeGroqSseStream(response, (token) => {
          if (!clientClosed) {
            sendSseEvent(res, 'token', { content: token });
          }
        });

        if (!clientClosed) {
          if (!fullText.trim()) {
            sendSseEvent(res, 'error', {
              error: 'Groq returned an empty response. Please try again.',
              code: 'EMPTY_RESPONSE',
            });
          } else {
            sendSseEvent(res, 'done', {
              content: fullText,
              language: resolveResponseLanguage(fullText, userLang),
              emotion: detectEmotion(fullText),
              model,
            });
          }
        }
      } catch (streamErr) {
        if (!clientClosed) {
          const msg =
            streamErr instanceof GroqApiError
              ? streamErr.message
              : 'The response stream was interrupted. Please try again.';
          const code = streamErr instanceof GroqApiError ? streamErr.code : 'STREAM_ERROR';
          sendSseEvent(res, 'error', { error: msg, code });
        }
      } finally {
        cleanup();
        if (!res.writableEnded) {
          res.end();
        }
      }
      return undefined;
    } catch (err) {
      if (clientClosed) {
        return undefined;
      }
      if (err instanceof GroqApiError) {
        return res.status(err.status).json({ error: err.message, code: err.code });
      }
      return res.status(502).json({
        error: 'Unable to complete chat request with Groq API.',
        code: 'UPSTREAM_UNAVAILABLE',
      });
    }
  }

  return { validateKey, listModels, postChat };
}

const defaultHandlers = createGroqHandlers();
export const validateKey = defaultHandlers.validateKey;
export const listModels = defaultHandlers.listModels;
export const postGroqChat = defaultHandlers.postChat;
