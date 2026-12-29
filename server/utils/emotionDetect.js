export const VALID_EMOTIONS = Object.freeze([
  'happy',
  'calm',
  'sad',
  'surprised',
  'playful',
  'thinking',
  'caring',
  'neutral',
]);

const EMOTION_KEYWORDS = [
  ['playful', [
    'joke', 'chutkula', 'hasao', 'funny', 'hasi', 'masti', 'prank', 'tease',
    'pagal', 'chhed', 'naughty', 'haha', 'hehe', 'lol', 'khel', 'mazak',
  ]],
  ['surprised', [
    'wow', 'arre waah', 'omg', 'shock', 'shocked', 'really', 'kya baat', 'unbelievable',
    'seriously', 'sach mein', 'hairaan', 'asliyat', 'wonder', 'whoa',
  ]],
  ['caring', [
    'khayal', 'sambhal', 'himmat', 'saath hoon', 'apna dhyan', 'take care',
    'chinta mat karo', "don't worry", 'sahara', 'main sun rahi', 'dil halka', 'fret not',
  ]],
  ['happy', [
    'great', 'awesome', 'nice', 'good job', 'well done', 'bahut achha', 'badhiya',
    'proud', 'happy', 'excellent', 'khushi', 'shaandar', 'smile', 'love', 'mazedaar',
    'superb', 'shukriya', 'thank you', 'thanks', 'congrats', 'badhaai', 'waah', 'mast',
    'zabardast', 'kamaal', 'party', 'hurray',
  ]],
  ['sad', [
    'sad', 'udaas', 'pareshan', 'dard', 'cry', 'rona', 'ro rahi', 'ro raha',
    'hurt', 'sorry', 'afsos', 'dukhi', 'dukh', 'heartbroken', 'mood kharab',
    'disappointed', 'mayus', 'broken', 'rona aa raha', 'depression', 'akele', 'lonely',
  ]],
  ['calm', [
    'calm', 'relax', 'tension', 'stress', 'slow', 'rest', 'shant', 'sukoon',
    'peace', 'chinta', 'fikar', 'saans', 'aram', 'dhyan', 'meditate', 'chill', 'peaceful',
  ]],
  ['thinking', [
    'soch', 'think', 'wonder', 'kaise', 'kyun', 'vichar', 'analyze', 'guess', 'kaun',
  ]],
];

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesAnyKeyword(lowerText, keywords) {
  return keywords.some((word) => {
    const pattern = new RegExp(`\\b${escapeRegex(word)}\\b`, 'i');
    return pattern.test(lowerText);
  });
}

export function detectEmotion(text) {
  if (!text || !text.trim()) {
    return 'neutral';
  }

  const lower = text.toLowerCase();
  for (const [emotion, keywords] of EMOTION_KEYWORDS) {
    if (matchesAnyKeyword(lower, keywords)) {
      return emotion;
    }
  }

  return 'neutral';
}
