import { describe, expect, it } from 'vitest';
import { EMOTION_CONFIG, getEmotionMeta } from '../utils/emotionMap.js';
import { detectTextLanguage } from '../utils/languageDetect.js';
import { detectUserName } from '../utils/userNameDetect.js';
import { writeStorage } from '../utils/storage.js';
import { GROQ_CONSOLE_URL, GROQ_SETUP_STEPS } from '../utils/onboardingSteps.js';

describe('Client Migrated Utilities', () => {
  it('maps all 8 emotions to unique portrait images and falls back gracefully to neutral', () => {
    expect(Object.keys(EMOTION_CONFIG)).toHaveLength(8);
    expect(getEmotionMeta('happy').image).toBe('/avatars/happy.jpg');
    expect(getEmotionMeta('playful').image).toBe('/avatars/playful.jpg');
    expect(getEmotionMeta('surprised').image).toBe('/avatars/surprised.jpg');
    expect(getEmotionMeta('thinking').image).toBe('/avatars/thinking.jpg');
    expect(getEmotionMeta('caring').image).toBe('/avatars/caring.jpg');
    expect(getEmotionMeta('sad').image).toBe('/avatars/sad.jpg');
    expect(getEmotionMeta('calm').image).toBe('/avatars/calm.jpg');
    expect(getEmotionMeta('neutral').image).toBe('/avatars/neutral.jpg');
    expect(getEmotionMeta('unknown-mood').key).toBe('neutral');
  });

  it('detects Hindi/Hinglish vs English for TTS voice selection', () => {
    expect(detectTextLanguage('Did you know space is silent?')).toBe('en');
    expect(detectTextLanguage('Aaj mera din achha tha')).toBe('hi');
    expect(detectTextLanguage('नमस्ते ध्वनि')).toBe('hi');
  });

  it('detects explicit names without matching "I am tired"', () => {
    expect(detectUserName('My name is Rohit')).toBe('Rohit');
    expect(detectUserName('Mera naam Priya hai')).toBe('Priya');
    expect(detectUserName('I am tired today')).toBe('');
    expect(detectUserName('I am happy!')).toBe('');
  });

  it('refuses to persist sensitive API key names in browser storage', () => {
    expect(() => writeStorage('dhwani_api_key', 'secret')).toThrow(/Refusing to persist/i);
    expect(() => writeStorage('xai_token', 'secret')).toThrow(/Refusing to persist/i);
  });

  it('defines concise 3-step onboarding pointing to console.groq.com/keys', () => {
    expect(GROQ_CONSOLE_URL).toBe('https://console.groq.com/keys');
    expect(GROQ_SETUP_STEPS).toHaveLength(3);
    expect(GROQ_SETUP_STEPS[0].title).toBe('Get a key');
    expect(GROQ_SETUP_STEPS[1].title).toBe('Paste it');
    expect(GROQ_SETUP_STEPS[2].title).toBe('Connect');
  });
});
