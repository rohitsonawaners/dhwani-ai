import { describe, expect, it } from 'vitest';
import {
  deleteConversationById,
  deriveConversationTitle,
  sanitizeConversations,
  upsertConversation,
} from '../utils/chatHistory.js';

describe('chatHistory utilities', () => {
  it('derives concise single-line titles', () => {
    expect(deriveConversationTitle('   Explain   black holes\nsimply  ')).toBe(
      'Explain black holes simply'
    );
    expect(deriveConversationTitle('')).toBe('New Conversation');
    expect(deriveConversationTitle('A'.repeat(80)).length).toBeLessThanOrEqual(42);
  });

  it('upserts and updates conversations without error/streaming messages', () => {
    const msgs = [
      { id: '1', role: 'user', content: 'Hello Dhwani' },
      { id: '2', role: 'assistant', content: 'Hi!', emotion: 'happy' },
      { id: '3', role: 'assistant', content: 'Oops', isError: true },
    ];
    const list = upsertConversation([], 'c1', msgs);
    expect(list).toHaveLength(1);
    expect(list[0].title).toBe('Hello Dhwani');
    expect(list[0].messages).toHaveLength(2);
  });

  it('deletes conversation by id and sanitizes malformed storage', () => {
    const cleaned = sanitizeConversations([
      null,
      { id: 'empty', messages: [] },
      { id: 'valid', updatedAt: 10, messages: [{ id: '1', role: 'user', content: 'Hi' }] },
    ]);
    expect(cleaned).toHaveLength(1);
    expect(deleteConversationById(cleaned, 'valid')).toHaveLength(0);
  });
});
