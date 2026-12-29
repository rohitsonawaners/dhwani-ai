import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { detectLanguage } from '../utils/languageDetect.js';
import { detectEmotion } from '../utils/emotionDetect.js';
import { buildMessages } from '../utils/promptBuilder.js';

describe('Migrated Language Detection', () => {
  it('detects English, Hindi Devanagari, and Hinglish accurately', () => {
    expect(detectLanguage('Tell me something interesting about space.')).toBe('english');
    expect(detectLanguage('Can you explain black holes simply?')).toBe('english');
    expect(detectLanguage('Aaj mera mood bahut achha hai.')).toBe('hinglish');
    expect(detectLanguage('Black hole simple language mein samjhao.')).toBe('hinglish');
    expect(detectLanguage('आज मेरा दिन बहुत अच्छा रहा।')).toBe('hindi');
    expect(detectLanguage('अब मुझसे हिंदी में बात करो।')).toBe('hindi');
    expect(detectLanguage('Now talk to me in English.')).toBe('english');
  });
});

describe('Migrated Emotion Detection', () => {
  it('classifies key companion emotions', () => {
    expect(detectEmotion('Tell me a funny joke!')).toBe('playful');
    expect(detectEmotion('Wow! Seriously?!')).toBe('surprised');
    expect(detectEmotion('I got my first client, so happy!')).toBe('happy');
    expect(detectEmotion('Aaj mood kharab hai, udaas hoon')).toBe('sad');
    expect(detectEmotion('Feeling lots of stress today')).toBe('calm');
    expect(detectEmotion('Take care, chinta mat karo')).toBe('caring');
    expect(detectEmotion('Hello there')).toBe('neutral');
  });
});

describe('Prompt Builder', () => {
  it('does not duplicate the latest user message in messages array', () => {
    const msgs = buildMessages({
      message: 'Tell me about black holes.',
      history: [
        { role: 'user', content: 'Hi' },
        { role: 'assistant', content: 'Hello!' },
      ],
      userLang: 'english',
      userName: 'Rohit',
    });

    expect(msgs[0].role).toBe('system');
    expect(msgs[0].content).toContain('ENGLISH');
    expect(msgs[0].content).toContain('Rohit');
    expect(msgs.slice(1)).toEqual([
      { role: 'user', content: 'Hi' },
      { role: 'assistant', content: 'Hello!' },
      { role: 'user', content: 'Tell me about black holes.' },
    ]);
  });
});

describe('Migrated Express Routes', () => {
  const app = createApp();

  it('POST /api/analyze detects language and emotion', async () => {
    const res = await request(app)
      .post('/api/analyze')
      .send({ message: 'Tell me a funny joke!' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ language: 'english', emotion: 'playful' });
  });

  it('POST /api/chat rejects empty messages with 400 when key is present', async () => {
    const res = await request(app)
      .post('/api/chat')
      .set('X-API-Key', 'gsk_testkey1234567890')
      .send({ message: '   ', model: 'llama-3.3-70b-versatile' });
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });

  it('POST /api/chat returns 401 MISSING_API_KEY without header key (no dummy replies)', async () => {
    const res = await request(app)
      .post('/api/chat')
      .send({ message: 'Aaj mera mood bahut achha hai.', model: 'llama-3.3-70b-versatile' });

    expect(res.status).toBe(401);
    expect(res.body.code).toBe('MISSING_API_KEY');
  });

  it('POST /save-key is removed and returns 404', async () => {
    const res = await request(app).post('/save-key').send({ apiKey: 'test' });
    expect(res.status).toBe(404);
  });
});
