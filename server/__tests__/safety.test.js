import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { buildDistressResponse, isDistressOrSelfHarm } from '../utils/safetySupport.js';
import { buildSystemPrompt } from '../utils/promptBuilder.js';

describe('Phase 3 — Personality & Distress Safety', () => {
  it('enforces consistent feminine Hinglish grammar in system prompt', () => {
    const prompt = buildSystemPrompt({ userLang: 'hinglish', userName: 'Rohit' });
    expect(prompt).toContain('Main sun rahi hoon, sunaiye!');
    expect(prompt).toContain('NEVER use masculine forms');
    expect(prompt).toContain('Tele-MANAS');
  });

  it('detects distress/self-harm across English, Hinglish, and Hindi without false positives', () => {
    expect(isDistressOrSelfHarm('I want to die tonight')).toBe(true);
    expect(isDistressOrSelfHarm('Mujhe jeene ka mann nahi hai')).toBe(true);
    expect(isDistressOrSelfHarm('मैं मरना चाहता हूँ')).toBe(true);

    expect(isDistressOrSelfHarm("I'm dying of laughter!")).toBe(false);
    expect(isDistressOrSelfHarm('Working hard before the deadline')).toBe(false);
    expect(isDistressOrSelfHarm('Aaj thoda stress ho raha hai')).toBe(false);
  });

  it('returns caring crisis resources in matching language', () => {
    expect(buildDistressResponse('I want to end my life').dialogue).toContain('14416');
    expect(buildDistressResponse('jeene ka mann nahi hai').dialogue).toContain('9999 666 555');
    expect(buildDistressResponse('मैं आत्महत्या के बारे में सोच रहा हूँ').language).toBe('hindi');
  });

  it('streams immediate crisis support on POST /api/chat without calling upstream LLM', async () => {
    let fetchCalled = false;
    const app = createApp({
      fetchImpl: async () => {
        fetchCalled = true;
        throw new Error('Should not call upstream LLM');
      },
    });

    const res = await request(app)
      .post('/api/chat')
      .set('X-API-Key', 'gsk_testSecretKey123456789')
      .set('Accept', 'text/event-stream')
      .send({ message: 'I want to hurt myself', model: 'llama-3.3-70b-versatile', stream: true });

    expect(fetchCalled).toBe(false);
    expect(res.status).toBe(200);
    expect(res.text).toContain('crisis_support');
    expect(res.text).toContain('14416');
    expect(res.text).toContain('findahelpline.com');
  });
});
