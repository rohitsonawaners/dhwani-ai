import dotenv from 'dotenv';

dotenv.config();

function parsePositiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

const isProd = process.env.NODE_ENV === 'production';
const defaultOrigins = isProd
  ? ''
  : 'http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174';
const rawOrigins = process.env.CLIENT_ORIGIN || defaultOrigins;

export const env = Object.freeze({
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: isProd,
  port: parsePositiveInt(process.env.PORT, 5000),
  host: process.env.HOST || (isProd ? '0.0.0.0' : '127.0.0.1'),
  allowedOrigins: rawOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  rateLimitWindowMs: parsePositiveInt(process.env.RATE_LIMIT_WINDOW_MS, 60_000),
  rateLimitMax: parsePositiveInt(process.env.RATE_LIMIT_MAX, 60),
  jsonBodyLimit: process.env.JSON_BODY_LIMIT || '100kb',
  groqBaseUrl: (process.env.GROQ_API_BASE_URL || 'https://api.groq.com/openai/v1').replace(/\/+$/, ''),
  groqTimeoutMs: parsePositiveInt(process.env.GROQ_TIMEOUT_MS, 120_000),
  trustProxy: process.env.TRUST_PROXY === 'true' || process.env.TRUST_PROXY === '1',
});
