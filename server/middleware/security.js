import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

export function createCorsMiddleware() {
  return cors({
    origin(origin, callback) {
      // Allow non-browser tools (curl/Supertest) without an Origin header
      if (!origin) {
        return callback(null, true);
      }
      if (env.allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Origin not allowed by CORS'));
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Key'],
    credentials: false,
    maxAge: 600,
  });
}

export function createSecurityHeaders() {
  return helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    referrerPolicy: { policy: 'no-referrer' },
    frameguard: { action: 'deny' },
    hsts: env.isProduction ? { maxAge: 15_552_000, includeSubDomains: true } : false,
  });
}

export function createApiRateLimiter() {
  return rateLimit({
    windowMs: env.rateLimitWindowMs,
    max: env.rateLimitMax,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Too many requests. Please slow down and try again shortly.',
      code: 'RATE_LIMITED',
    },
  });
}

export function createValidateRateLimiter() {
  return rateLimit({
    windowMs: env.rateLimitWindowMs,
    max: Math.min(env.rateLimitMax, 20),
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Too many API key validation attempts. Please wait a minute and try again.',
      code: 'RATE_LIMITED',
    },
  });
}

export function createChatRateLimiter() {
  return rateLimit({
    windowMs: env.rateLimitWindowMs,
    max: Math.min(env.rateLimitMax, 30),
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      error: 'Too many chat requests. Please wait a moment and try again.',
      code: 'RATE_LIMITED',
    },
  });
}
