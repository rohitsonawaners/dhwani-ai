import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';

describe('Phase 1 Foundation — Health & Security Middleware', () => {
  const app = createApp();

  it('GET /api/health returns 200 and stateless metadata', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      status: 'ok',
      service: 'Dhwani AI Backend',
      version: '2.0.0',
      mode: 'byok-stateless',
      database: 'none',
    });
    expect(typeof res.body.timestamp).toBe('string');
  });

  it('sets Helmet hardening headers including Referrer-Policy: no-referrer', async () => {
    const res = await request(app).get('/api/health');
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['referrer-policy']).toBe('no-referrer');
  });

  it('returns 404 JSON for unknown routes', async () => {
    const res = await request(app).get('/api/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty('error');
  });

  it('rejects disallowed CORS origins with 403', async () => {
    const res = await request(app)
      .get('/api/health')
      .set('Origin', 'https://evil.example.com');
    expect(res.status).toBe(403);
    expect(res.body).toHaveProperty('error');
  });
});
