const DEVANAGARI_REGEX = /[\u0900-\u097F]/;

const HINGLISH_MARKERS = new Set([
  'kya', 'kyun', 'kyu', 'kaise', 'kaisa', 'kaisi', 'hai', 'hain', 'hoon', 'hun', 'ho',
  'tha', 'thi', 'the', 'aaj', 'kal', 'abhi', 'kabhi', 'phir', 'pehle',
  'mera', 'meri', 'mere', 'tera', 'teri', 'tere', 'apna', 'apni', 'apne',
  'mujhe', 'tujhe', 'humein', 'hum', 'tum', 'aap', 'aapka', 'aapki', 'aapke',
  'bahut', 'bohot', 'achha', 'achhi', 'achhe', 'theek', 'yaar', 'dost',
  'nahi', 'nahin', 'mat', 'bhi', 'toh', 'aur', 'lekin', 'mein',
  'kar', 'karo', 'karna', 'karein', 'raha', 'rahi', 'rahe', 'batao', 'suno', 'samjhao',
]);

export function detectTextLanguage(text) {
  if (!text || !text.trim()) return 'en';
  if (DEVANAGARI_REGEX.test(text)) return 'hi';

  const words = text.toLowerCase().match(/\b[a-z]+\b/g) || [];
  const hasHinglish = words.some((word) => HINGLISH_MARKERS.has(word));
  return hasHinglish ? 'hi' : 'en';
}
