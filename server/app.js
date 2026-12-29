import express from 'express';
import { env } from './config/env.js';
import { createApiRouter } from './routes/api.js';
import {
  createApiRateLimiter,
  createCorsMiddleware,
  createSecurityHeaders,
} from './middleware/security.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

export function createApp(options = {}) {
  const app = express();

  app.disable('x-powered-by');
  if (env.trustProxy) {
    app.set('trust proxy', 1);
  }
  app.use(createSecurityHeaders());
  app.use(createCorsMiddleware());
  app.use(express.json({ limit: env.jsonBodyLimit }));
  app.use('/api', createApiRateLimiter(), createApiRouter(options));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
