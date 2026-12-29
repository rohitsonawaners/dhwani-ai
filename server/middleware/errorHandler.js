import { safeLogError } from '../utils/logger.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.path}`,
  });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, _next) {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON payload.' });
  }

  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request payload is too large.' });
  }

  if (err && err.message === 'Origin not allowed by CORS') {
    return res.status(403).json({ error: 'Request origin is not permitted.' });
  }

  // Never log request bodies, headers, or credentials; never leak stack traces
  const status = Number.isInteger(err?.status) && err.status >= 400 && err.status < 600
    ? err.status
    : 500;

  if (status >= 500) {
    safeLogError('[Dhwani AI Server] Request error', err, req?.groqApiKey);
  }

  return res.status(status).json({
    error: status === 500 ? 'Internal server error.' : (err?.message || 'Request failed.'),
  });
}
