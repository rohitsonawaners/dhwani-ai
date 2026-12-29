const SKIP_WORDS = new Set([
  'dost', 'yaar', 'theek', 'good', 'happy', 'sad', 'tired', 'stressed', 'busy',
  'fine', 'okay', 'ok', 'sorry', 'ready', 'here', 'back', 'free', 'new',
  'kaun', 'dhwani', 'joke', 'listening', 'online', 'not', 'very', 'feeling', 'going',
]);

/**
 * Extracts user's name only from explicit self-introduction patterns.
 * Avoids false positives like "I am tired" or "main sun raha hoon".
 */
export function detectUserName(text) {
  if (!text || typeof text !== 'string') return '';

  const patterns = [
    /(?:my name is|call me|mera naam)\s+([A-Za-z\u0900-\u097F]{2,24})/i,
    /(?:naam hai)\s+([A-Za-z\u0900-\u097F]{2,24})/i,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match && match[1]) {
      const candidate = match[1].trim();
      if (!SKIP_WORDS.has(candidate.toLowerCase())) {
        return candidate.charAt(0).toUpperCase() + candidate.slice(1);
      }
    }
  }

  return '';
}
