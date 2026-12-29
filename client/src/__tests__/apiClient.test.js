import { describe, expect, it } from 'vitest';
import { buildApiUrl, parseSseBlock } from '../services/apiClient.js';

describe('apiClient', () => {
  it('normalizes leading slashes', () => {
    expect(buildApiUrl('api/health')).toBe('/api/health');
    expect(buildApiUrl('/api/health')).toBe('/api/health');
  });

  it('parses SSE event blocks accurately', () => {
    expect(parseSseBlock('event: token\ndata: {"content":"Hello"}')).toEqual({
      event: 'token',
      data: { content: 'Hello' },
    });
    expect(parseSseBlock('event: done\ndata: {"emotion":"happy","language":"english"}')).toEqual({
      event: 'done',
      data: { emotion: 'happy', language: 'english' },
    });
    expect(parseSseBlock(': comment only')).toBeNull();
  });
});
