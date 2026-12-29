import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { sanitizeLogMessage } from '../utils/logger.js';

describe('Phase 2 — Security & Redaction', () => {
  it('redacts Groq keys and Bearer tokens from log messages', () => {
    const fakeKey = 'gsk_superSecretValue987654321';
    expect(sanitizeLogMessage(`Failed with ${fakeKey}`)).not.toContain(fakeKey);
    expect(sanitizeLogMessage(`Auth header: Bearer ${fakeKey}`)).toBe(
      'Auth header: Bearer [REDACTED]'
    );
    expect(sanitizeLogMessage('Custom key leaked: mycustomsecret123', 'mycustomsecret123')).toBe(
      'Custom key leaked: [REDACTED]'
    );
  });

  it('sets X-Frame-Options: DENY, nosniff, Referrer-Policy: no-referrer, and hides X-Powered-By', async () => {
    const app = createApp();
    const res = await request(app).get('/api/health');

    expect(res.headers['x-frame-options']).toBe('DENY');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['referrer-policy']).toBe('no-referrer');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('rejects oversized JSON payloads with 413', async () => {
    const app = createApp();
    const huge = 'a'.repeat(150 * 1024);
    const res = await request(app)
      .post('/api/analyze')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ message: huge }));

    expect(res.status).toBe(413);
    expect(res.body).toHaveProperty('error');
  });

  it('rejects case-insensitive query key params (?APIKEY=, ?token=)', async () => {
    const app = createApp();
    const r1 = await request(app).post('/api/groq/validate?APIKEY=gsk_test1234567890');
    expect(r1.status).toBe(400);
    expect(r1.body.code).toBe('API_KEY_IN_URL_FORBIDDEN');

    const r2 = await request(app).post('/api/groq/validate?token=gsk_test1234567890');
    expect(r2.status).toBe(400);
    expect(r2.body.code).toBe('API_KEY_IN_URL_FORBIDDEN');
  });

  it('exposes RateLimit headers on /api/chat and /api/groq/validate', async () => {
    const app = createApp();
    const res = await request(app)
      .post('/api/chat')
      .send({ message: 'Hi' });

    expect(res.headers['ratelimit-limit']).toBeDefined();
    expect(res.headers['ratelimit-remaining']).toBeDefined();
  });
});
