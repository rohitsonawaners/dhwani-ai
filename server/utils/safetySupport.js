import { detectLanguage } from './languageDetect.js';

const DISTRESS_PATTERNS = [
  /\b(suicide|suicidal|kill myself|end my life|end it all|want to die|wish i was dead|better off dead|no reason to live|self[- ]?harm|cut myself|hurt myself)\b/i,
  /\b(marna chaht[ai]|mar jaana chaht[ai]|zindagi khatam|jeene ka man+ nahi|apni jaan|khud ko nuksan|khud ko chot|aatmhatya|aatmahatya)\b/i,
  /(आत्महत्या|मरना चाहता|मरना चाहती|जीने का मन नहीं|खुद को नुकसान|जान देना)/,
];

// Idioms that should NOT trigger crisis response
const FALSE_POSITIVE_PATTERNS = [
  /\b(dying of laughter|die laughing|kill time|killing it|dead tired|deadline)\b/i,
];

export function isDistressOrSelfHarm(text) {
  if (!text || typeof text !== 'string') return false;
  const trimmed = text.trim();
  if (!trimmed) return false;
  if (FALSE_POSITIVE_PATTERNS.some((p) => p.test(trimmed))) {
    return false;
  }
  return DISTRESS_PATTERNS.some((p) => p.test(trimmed));
}

export function buildDistressResponse(text) {
  const lang = detectLanguage(text);

  if (lang === 'hindi') {
    return {
      language: 'hindi',
      emotion: 'caring',
      safety: 'crisis_support',
      dialogue: [
        'यह सुनकर मुझे सच में चिंता हो रही है — आप इस समय अकेले नहीं हैं। मैं एक AI हूँ, इसलिए मैं आपकी पूरी तरह से मदद नहीं कर सकती, लेकिन असली और भरोसेमंद मदद अभी उपलब्ध है:',
        '',
        '- **Tele-MANAS (भारत, 24×7 मुफ़्त):** `14416` या `1-800-891-4416`',
        '- **Vandrevala Foundation (भारत, 24×7):** `9999 666 555`',
        '- **अंतरराष्ट्रीय हेल्पलाइन:** https://findahelpline.com/',
        '- अगर आप तुरंत ख़तरे में हैं, तो कृपया अपने नज़दीकी **112** (आपातकालीन सेवा) या किसी भरोसेमंद दोस्त/परिवार के सदस्य से अभी बात करें।',
        '',
        'आपका जीवन महत्वपूर्ण है। कृपया किसी ऐसे इंसान से संपर्क करें जो अभी आपका साथ दे सके।',
      ].join('\n'),
    };
  }

  if (lang === 'hinglish') {
    return {
      language: 'hinglish',
      emotion: 'caring',
      safety: 'crisis_support',
      dialogue: [
        'Yeh sunkar mujhe sach mein fikar ho rahi hai — aap is waqt akele nahi hain. Main ek AI hoon, isliye professional madad ki jagah nahi le sakti, par real aur bharosemand help abhi available hai:',
        '',
        '- **Tele-MANAS (India, 24×7 free):** `14416` ya `1-800-891-4416`',
        '- **Vandrevala Foundation (India, 24×7):** `9999 666 555`',
        '- **International helplines:** https://findahelpline.com/',
        '- Agar aap turant khatre mein hain, to please abhi **112** (India emergency) par call karein ya kisi close friend/family member se baat karein.',
        '',
        'Please apna khayal rakhiye — kisi aise insaan se baat karein jo abhi aapke saath khada ho sake.',
      ].join('\n'),
    };
  }

  return {
    language: 'english',
    emotion: 'caring',
    safety: 'crisis_support',
    dialogue: [
      "I'm really glad you spoke up, and I'm sorry you're carrying so much right now. I'm an AI and can't provide crisis support, so please reach out to a real person who can help right away:",
      '',
      '- **India — Tele-MANAS (24×7, free):** `14416` or `1-800-891-4416`',
      '- **India — Vandrevala Foundation (24×7):** `9999 666 555`',
      '- **International:** https://findahelpline.com/',
      '- If you are in immediate danger, please call your local emergency number (`112` in India) or contact someone you trust right now.',
      '',
      "You don't have to go through this alone.",
    ].join('\n'),
  };
}
