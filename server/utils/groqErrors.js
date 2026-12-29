/**
 * Redacts any occurrence of a caller's Groq API key from text as defense-in-depth.
 */
export function redactApiKey(text, apiKey) {
  if (!text || typeof text !== 'string') return '';
  let clean = text;
  if (apiKey && typeof apiKey === 'string' && apiKey.trim().length >= 6) {
    clean = clean.split(apiKey.trim()).join('[REDACTED]');
  }
  return clean.replace(/gsk_[A-Za-z0-9_-]{8,}/g, '[REDACTED]');
}

const CREDIT_PATTERN = /credit|billing|balance|quota|insufficient|spending limit|exhausted|payment/i;

/**
 * Maps Groq HTTP status codes and runtime errors into safe, user-friendly responses.
 */
export function mapGroqHttpError(status, rawBodyText = '', apiKey = '') {
  let detail = '';
  try {
    const parsed = JSON.parse(rawBodyText);
    detail = parsed?.error?.message || parsed?.error || parsed?.message || '';
  } catch {
    detail = '';
  }

  const safeDetail = redactApiKey(typeof detail === 'string' ? detail : '', apiKey);

  if (status === 401) {
    return {
      status: 401,
      code: 'INVALID_API_KEY',
      message:
        'Invalid Groq API key. Please check your key in console.groq.com (starts with gsk_) and try again.',
    };
  }

  if (status === 402 || ((status === 403 || status === 429) && CREDIT_PATTERN.test(safeDetail))) {
    return {
      status: 402,
      code: 'INSUFFICIENT_CREDITS',
      message:
        'Your Groq account has reached a billing or quota limit. Please check your usage in console.groq.com.',
    };
  }

  if (status === 403) {
    return {
      status: 403,
      code: 'FORBIDDEN',
      message: 'Your Groq API key does not have permission for this model or request.',
    };
  }

  if (status === 404) {
    return {
      status: 404,
      code: 'MODEL_NOT_FOUND',
      message: 'The selected Groq model was not found or may be deprecated. Please pick another model.',
    };
  }

  if (status === 429) {
    return {
      status: 429,
      code: 'RATE_LIMITED',
      message: 'Groq rate limit reached on your account. Please wait a moment and try again.',
    };
  }

  if (status === 400 || status === 422) {
    return {
      status: 400,
      code: 'BAD_REQUEST',
      message: safeDetail
        ? `Invalid request to Groq API: ${safeDetail.slice(0, 200)}`
        : 'The request was rejected by the Groq API. Please check your message and selected model.',
    };
  }

  return {
    status: 502,
    code: 'UPSTREAM_UNAVAILABLE',
    message: 'Groq API is temporarily unavailable. Please try again in a moment.',
  };
}

export function mapGroqNetworkError(err, didTimeout = false) {
  if (didTimeout || err?.name === 'TimeoutError') {
    return {
      status: 504,
      code: 'UPSTREAM_TIMEOUT',
      message: 'The request to Groq API timed out. Please try again or pick a faster model.',
    };
  }

  return {
    status: 502,
    code: 'NETWORK_ERROR',
    message: 'Could not reach Groq API. Please check your internet connection and try again.',
  };
}

export class GroqApiError extends Error {
  constructor({ status, code, message }) {
    super(message);
    this.name = 'GroqApiError';
    this.status = status;
    this.code = code;
  }
}
