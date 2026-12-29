const MAX_CONVERSATIONS = 25;
const MAX_MESSAGES_PER_CHAT = 60;
const MAX_TITLE_LENGTH = 42;

export function createConversationId() {
  return `chat-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function deriveConversationTitle(text) {
  const clean = String(text || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return 'New Conversation';
  return clean.length > MAX_TITLE_LENGTH
    ? `${clean.slice(0, MAX_TITLE_LENGTH - 1).trimEnd()}…`
    : clean;
}

export function sanitizeMessages(messages) {
  if (!Array.isArray(messages)) return [];
  return messages
    .filter(
      (m) =>
        m &&
        typeof m === 'object' &&
        (m.role === 'user' || m.role === 'assistant') &&
        typeof m.content === 'string' &&
        !m.isError &&
        !m.isStreaming
    )
    .slice(-MAX_MESSAGES_PER_CHAT)
    .map((m) => ({
      id: typeof m.id === 'string' ? m.id : createConversationId(),
      role: m.role,
      content: m.content,
      time: typeof m.time === 'string' ? m.time : '',
      emotion: typeof m.emotion === 'string' ? m.emotion : 'neutral',
      language: typeof m.language === 'string' ? m.language : null,
    }));
}

export function sanitizeConversations(raw) {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((c) => c && typeof c === 'object' && typeof c.id === 'string')
    .map((c) => {
      const messages = sanitizeMessages(c.messages);
      const firstUser = messages.find((m) => m.role === 'user');
      return {
        id: c.id,
        title:
          typeof c.title === 'string' && c.title.trim()
            ? c.title.trim().slice(0, MAX_TITLE_LENGTH)
            : deriveConversationTitle(firstUser?.content),
        updatedAt: typeof c.updatedAt === 'number' ? c.updatedAt : Date.now(),
        messages,
      };
    })
    .filter((c) => c.messages.length > 0)
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, MAX_CONVERSATIONS);
}

export function upsertConversation(list, id, messages) {
  const cleanMessages = sanitizeMessages(messages);
  if (cleanMessages.length === 0) {
    return list;
  }

  const firstUser = cleanMessages.find((m) => m.role === 'user');
  const title = deriveConversationTitle(firstUser?.content);
  const existing = list.find((c) => c.id === id);

  const updated = {
    id,
    title: existing && existing.title !== 'New Conversation' ? existing.title : title,
    updatedAt: Date.now(),
    messages: cleanMessages,
  };

  return [updated, ...list.filter((c) => c.id !== id)]
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, MAX_CONVERSATIONS);
}

export function deleteConversationById(list, id) {
  return list.filter((c) => c.id !== id);
}
