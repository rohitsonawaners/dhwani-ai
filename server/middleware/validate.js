const MAX_MESSAGE_LENGTH = 8000;
const MAX_HISTORY_ITEMS = 20;
const MAX_HISTORY_CONTENT_LENGTH = 8000;
const MAX_USER_NAME_LENGTH = 60;
const MAX_API_KEY_LENGTH = 512;

/**
 * Extracts user's BYOK Groq API key strictly from request headers.
 * Rejects keys passed in URL query strings or JSON bodies.
 */
export function extractApiKey(req, res, next) {
  const queryKeys = req.query ? Object.keys(req.query) : [];
  if (queryKeys.some((k) => /(api[-_]?key|^key$|token|secret)/i.test(k))) {
    return res.status(400).json({
      error: 'API keys must not be sent in URL query parameters. Send via X-API-Key header.',
      code: 'API_KEY_IN_URL_FORBIDDEN',
    });
  }

  const bodyKeys = req.body && typeof req.body === 'object' ? Object.keys(req.body) : [];
  if (bodyKeys.some((k) => /^api[-_]?key$/i.test(k))) {
    return res.status(400).json({
      error: 'API keys must not be sent in the request body. Send via X-API-Key header.',
      code: 'API_KEY_IN_BODY_FORBIDDEN',
    });
  }

  const headerKey = req.get('x-api-key');
  const authHeader = req.get('authorization');

  let rawKey = '';
  if (typeof headerKey === 'string' && headerKey.trim()) {
    rawKey = headerKey.trim();
  } else if (typeof authHeader === 'string' && authHeader.toLowerCase().startsWith('bearer ')) {
    rawKey = authHeader.slice(7).trim();
  }

  if (!rawKey) {
    return res.status(401).json({
      error: 'Missing Groq API key. Please connect your API key from console.groq.com first.',
      code: 'MISSING_API_KEY',
    });
  }

  if (rawKey.length < 10 || rawKey.length > MAX_API_KEY_LENGTH || /\s/.test(rawKey)) {
    return res.status(401).json({
      error: 'Invalid API key format. Please paste a valid Groq API key (starts with gsk_).',
      code: 'INVALID_API_KEY_FORMAT',
    });
  }

  // Held strictly on req for the lifetime of this single stateless request
  req.groqApiKey = rawKey;
  return next();
}

export function validateChatRequest(req, res, next) {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return res.status(400).json({ error: 'Request body must be a JSON object.' });
  }

  const rawMessage = body.message;
  if (typeof rawMessage !== 'string' || !rawMessage.trim()) {
    return res.status(400).json({ error: 'Message cannot be empty.' });
  }

  const message = rawMessage.trim();
  if (message.length > MAX_MESSAGE_LENGTH) {
    return res.status(400).json({
      error: `Message is too long (maximum ${MAX_MESSAGE_LENGTH} characters).`,
    });
  }

  const sanitizedHistory = [];
  if (body.history !== undefined) {
    if (!Array.isArray(body.history)) {
      return res.status(400).json({ error: 'History must be an array.' });
    }
    const slice = body.history.slice(-MAX_HISTORY_ITEMS);
    for (const item of slice) {
      if (
        item &&
        typeof item === 'object' &&
        (item.role === 'user' || item.role === 'assistant') &&
        typeof item.content === 'string' &&
        item.content.trim()
      ) {
        sanitizedHistory.push({
          role: item.role,
          content: item.content.trim().slice(0, MAX_HISTORY_CONTENT_LENGTH),
        });
      }
    }
  }

  const userName =
    typeof body.userName === 'string'
      ? body.userName.trim().slice(0, MAX_USER_NAME_LENGTH)
      : '';

  const model =
    typeof body.model === 'string' && body.model.trim()
      ? body.model.trim().slice(0, 120)
      : '';

  const stream = body.stream !== false;

  req.validatedChat = {
    message,
    history: sanitizedHistory,
    userName,
    model,
    stream,
  };

  return next();
}
