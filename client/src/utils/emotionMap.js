export const EMOTION_CONFIG = Object.freeze({
  happy: {
    image: '/avatars/happy.jpg',
    label: 'Happy & Cheerful',
    color: '#fbbf24',
  },
  playful: {
    image: '/avatars/playful.jpg',
    label: 'Playful & Fun',
    color: '#ec4899',
  },
  surprised: {
    image: '/avatars/surprised.jpg',
    label: 'Surprised & Lively',
    color: '#38bdf8',
  },
  calm: {
    image: '/avatars/calm.jpg',
    label: 'Peaceful & Relaxed',
    color: '#38bdf8',
  },
  caring: {
    image: '/avatars/caring.jpg',
    label: 'Warm & Caring',
    color: '#34d399',
  },
  sad: {
    image: '/avatars/sad.jpg',
    label: 'Empathetic & Gentle',
    color: '#818cf8',
  },
  thinking: {
    image: '/avatars/thinking.jpg',
    label: 'Thinking...',
    color: '#a78bfa',
  },
  neutral: {
    image: '/avatars/neutral.jpg',
    label: 'Calm & Ready',
    color: '#f472b6',
  },
});

export function getEmotionMeta(emotion) {
  const key = (emotion || 'neutral').toLowerCase();
  return {
    key: EMOTION_CONFIG[key] ? key : 'neutral',
    ...(EMOTION_CONFIG[key] || EMOTION_CONFIG.neutral),
  };
}

export const QUICK_PROMPTS = Object.freeze([
  { label: 'Namaste Dhwani!', text: 'Namaste Dhwani! Kaisi ho?' },
  { label: 'Ek joke sunao', text: 'Ek mazedaar joke sunao na!' },
  { label: 'Stress ho raha hai', text: 'Thoda stress ho raha hai, kya karun?' },
  { label: 'Got my first client!', text: 'I got my first client today!' },
  { label: 'Motivation please', text: 'Give me some motivation for today!' },
  { label: 'Space fact', text: 'Tell me something interesting about space.' },
]);
