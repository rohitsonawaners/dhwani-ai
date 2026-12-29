import { redactApiKey } from './groqErrors.js';

/**
 * Redacts potential Bearer tokens, X-API-Key headers, and Groq key prefixes from any log string.
 */
export function sanitizeLogMessage(value, apiKey = '') {
  const raw = typeof value === 'string' ? value : String(value ?? '');
  return redactApiKey(raw, apiKey).replace(/Bearer\s+[A-Za-z0-9._-]+/gi, 'Bearer [REDACTED]');
}

export function safeLogInfo(message) {
  console.log(sanitizeLogMessage(message));
}

export function safeLogError(message, err, apiKey = '') {
  const summary = err?.code || err?.name || 'Error';
  console.error(sanitizeLogMessage(`${message} (${summary})`, apiKey));
}
