import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';

const FAKE_KEY = 'gsk_mockSecretKey9876543210abc';

function makeJsonResponse(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function makeSseResponse(chunks) {
  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk));
      }
      controller.close();
    },
  });
  return new Response(stream, {
    status: 200,
    headers: { 'Content-Type': 'text/event-stream' },
  });
}

describe('Groq BYOK API Integration (Mocked)', () => {
  it('validates Groq API key, filters inactive/non-chat models, and never echoes key', async () => {
    const mockFetch = async (url, init) => {
      expect(url).toBe('https://api.groq.com/openai/v1/models');
      expect(init.headers.Authorization).toBe(`Bearer ${FAKE_KEY}`);
      return makeJsonResponse(200, {
        data: [
          { id: 'whisper-large-v3', active: true, owned_by: 'OpenAI' },
          { id: 'old-disabled-model', active: false, owned_by: 'Meta' },
          { id: 'llama-3.3-70b-versatile', active: true, owned_by: 'Meta' },
          { id: 'llama-3.1-8b-instant', active: true, owned_by: 'Meta' },
        ],
      });
    };

    const app = createApp({ fetchImpl: mockFetch });
    const res = await request(app)
      .post('/api/groq/validate')
      .set('X-API-Key', FAKE_KEY);

    expect(res.status).toBe(200);
    expect(res.body.connected).toBe(true);
    expect(res.body.provider).toBe('groq');
    expect(res.body.models.map((m) => m.id)).toEqual([
      'llama-3.1-8b-instant',
      'llama-3.3-70b-versatile',
    ]);
    expect(res.body.defaultModel).toBe('llama-3.3-70b-versatile');
    expect(JSON.stringify(res.body)).not.toContain(FAKE_KEY);
  });

  it('rejects API keys placed in URL query strings or JSON body', async () => {
    const app = createApp();
    const qRes = await request(app).post(`/api/groq/validate?apiKey=${FAKE_KEY}`);
    expect(qRes.status).toBe(400);
    expect(qRes.body.code).toBe('API_KEY_IN_URL_FORBIDDEN');

    const bRes = await request(app)
      .post('/api/groq/validate')
      .send({ apiKey: FAKE_KEY });
    expect(bRes.status).toBe(400);
    expect(bRes.body.code).toBe('API_KEY_IN_BODY_FORBIDDEN');
  });

  it('maps 401, 402/quota, 403, 404, 429, and network failures safely', async () => {
    const cases = [
      { status: 401, body: { error: `Bad key ${FAKE_KEY}` }, expectStatus: 401, expectCode: 'INVALID_API_KEY' },
      { status: 402, body: { error: 'Insufficient credits' }, expectStatus: 402, expectCode: 'INSUFFICIENT_CREDITS' },
      { status: 403, body: { error: 'Model forbidden' }, expectStatus: 403, expectCode: 'FORBIDDEN' },
      { status: 404, body: { error: 'Model not found' }, expectStatus: 404, expectCode: 'MODEL_NOT_FOUND' },
      { status: 429, body: { error: 'Too many requests' }, expectStatus: 429, expectCode: 'RATE_LIMITED' },
    ];

    for (const tc of cases) {
      const app = createApp({
        fetchImpl: async () => makeJsonResponse(tc.status, tc.body),
      });
      const res = await request(app)
        .post('/api/groq/validate')
        .set('X-API-Key', FAKE_KEY);

      expect(res.status).toBe(tc.expectStatus);
      expect(res.body.code).toBe(tc.expectCode);
      expect(JSON.stringify(res.body)).not.toContain(FAKE_KEY);
    }

    const networkApp = createApp({
      fetchImpl: async () => {
        throw new TypeError('fetch failed');
      },
    });
    const netRes = await request(networkApp)
      .post('/api/groq/validate')
      .set('X-API-Key', FAKE_KEY);
    expect(netRes.status).toBe(502);
    expect(netRes.body.code).toBe('NETWORK_ERROR');
  });

  it('maps timeout errors to 504 UPSTREAM_TIMEOUT', async () => {
    const app = createApp({
      fetchImpl: async () => {
        const err = new Error('timed out');
        err.name = 'TimeoutError';
        throw err;
      },
    });
    const res = await request(app)
      .post('/api/groq/validate')
      .set('X-API-Key', FAKE_KEY);
    expect(res.status).toBe(504);
    expect(res.body.code).toBe('UPSTREAM_TIMEOUT');
  });

  it('requires model selection on /api/chat', async () => {
    const app = createApp();
    const res = await request(app)
      .post('/api/chat')
      .set('X-API-Key', FAKE_KEY)
      .send({ message: 'Hello!' });
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('MISSING_MODEL');
  });

  it('handles non-streaming JSON chat completions', async () => {
    const app = createApp({
      fetchImpl: async (url) => {
        expect(url).toBe('https://api.groq.com/openai/v1/chat/completions');
        return makeJsonResponse(200, {
          choices: [
            {
              message: {
                content: 'That is awesome news! So happy for you!',
              },
            },
          ],
        });
      },
    });

    const res = await request(app)
      .post('/api/chat')
      .set('X-API-Key', FAKE_KEY)
      .set('Accept', 'application/json')
      .send({ message: 'I got my first client!', model: 'llama-3.3-70b-versatile', stream: false });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      dialogue: 'That is awesome news! So happy for you!',
      emotion: 'happy',
      language: 'english',
      model: 'llama-3.3-70b-versatile',
    });
    expect(JSON.stringify(res.body)).not.toContain(FAKE_KEY);
  });

  it('streams SSE tokens and final metadata from Groq chat completions', async () => {
    const app = createApp({
      fetchImpl: async () =>
        makeSseResponse([
          'data: {"choices":[{"delta":{"content":"Haha, "}}]}\n\n',
          'data: {"choices":[{"delta":{"content":"that joke is funny!"}}]}\n\n',
          'data: [DONE]\n\n',
        ]),
    });

    const res = await request(app)
      .post('/api/chat')
      .set('X-API-Key', FAKE_KEY)
      .set('Accept', 'text/event-stream')
      .send({ message: 'Tell me a joke', model: 'llama-3.3-70b-versatile', stream: true });

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/event-stream');
    expect(res.text).toContain('event: meta');
    expect(res.text).toContain('event: token');
    expect(res.text).toContain('Haha, ');
    expect(res.text).toContain('that joke is funny!');
    expect(res.text).toContain('event: done');
    expect(res.text).toContain('"emotion":"playful"');
    expect(res.text).not.toContain(FAKE_KEY);
  });
});
