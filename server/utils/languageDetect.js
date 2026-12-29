const DEVANAGARI_REGEX = /[\u0900-\u097F]/;

const ENGLISH_SWITCH_REGEX =
  /\b(in english|talk in english|speak in english|switch to english|talk to me in english|now talk to me in english)\b/i;

const HINDI_SWITCH_REGEX =
  /\b(in hindi|hindi mein|hindi me|shuddh hindi|ab hindi|mujhse hindi|ab se hindi|ab hindi mein)\b/i;

const HINGLISH_MARKERS = new Set([
  'kya', 'kyun', 'kyu', 'kaise', 'kaisa', 'kaisi', 'hai', 'hain', 'hoon', 'hun', 'ho',
  'tha', 'thi', 'the', 'aaj', 'kal', 'parson', 'abhi', 'kabhi', 'phir', 'pehle',
  'mera', 'meri', 'mere', 'tera', 'teri', 'tere', 'apna', 'apni', 'apne',
  'mujhe', 'tujhe', 'humein', 'hum', 'tum', 'aap', 'aapka', 'aapki', 'aapke',
  'bahut', 'bohot', 'achha', 'achhi', 'achhe', 'bura', 'buri', 'theek',
  'yaar', 'dost', 'bhai', 'shukriya', 'dhanyawad', 'alvida', 'namaste',
  'nahi', 'nahin', 'mat', 'bhi', 'toh', 'aur', 'lekin', 'mein',
  'kar', 'karo', 'karna', 'karein', 'karun', 'raha', 'rahi', 'rahe',
  'batao', 'bolo', 'suno', 'samjhao', 'hasao', 'chalo', 'jao', 'dekh',
  'kuch', 'sab', 'yeh', 'ye', 'woh', 'wo', 'kaun', 'kahan', 'chutkula', 'pareshan',
]);

/**
 * Detects user/response language from text: 'hindi' | 'hinglish' | 'english'.
 */
export function detectLanguage(text) {
  if (!text || !text.trim()) {
    return 'english';
  }

  if (DEVANAGARI_REGEX.test(text)) {
    return 'hindi';
  }

  const lower = text.toLowerCase().trim();

  if (ENGLISH_SWITCH_REGEX.test(lower)) {
    return 'english';
  }
  if (HINDI_SWITCH_REGEX.test(lower)) {
    return 'hindi';
  }

  const words = lower.match(/\b[a-z]+\b/g) || [];
  if (words.length === 0) {
    return 'english';
  }

  const hasHinglish = words.some((word) => HINGLISH_MARKERS.has(word));
  return hasHinglish ? 'hinglish' : 'english';
}

export function resolveResponseLanguage(replyText, userLang) {
  if (replyText && DEVANAGARI_REGEX.test(replyText)) {
    return 'hindi';
  }
  if (userLang === 'english') {
    return 'english';
  }
  return detectLanguage(replyText || '') || userLang || 'english';
}
