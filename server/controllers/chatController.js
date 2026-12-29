import { detectLanguage } from '../utils/languageDetect.js';
import { detectEmotion } from '../utils/emotionDetect.js';

export function analyzeMessage(req, res) {
  const { message } = req.validatedChat;
  return res.status(200).json({
    language: detectLanguage(message),
    emotion: detectEmotion(message),
  });
}
