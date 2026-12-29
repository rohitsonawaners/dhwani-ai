import { useEffect, useState } from 'react';
import { getEmotionMeta } from '../utils/emotionMap.js';

export function CompanionPortrait({ emotion = 'neutral', size = 36, className = '' }) {
  const meta = getEmotionMeta(emotion);
  const [imgSrc, setImgSrc] = useState(meta.image);

  useEffect(() => {
    setImgSrc(meta.image);
  }, [meta.image]);

  return (
    <img
      src={imgSrc}
      alt={`Dhwani AI — ${meta.label}`}
      width={size}
      height={size}
      draggable={false}
      className={`companion-portrait-img ${className}`}
      style={{ width: size, height: size }}
      onError={() => setImgSrc('/avatars/neutral.jpg')}
    />
  );
}

export default function CompanionAvatar({ emotion, isSpeaking }) {
  const meta = getEmotionMeta(emotion);
  const [imgSrc, setImgSrc] = useState(meta.image);

  useEffect(() => {
    setImgSrc(meta.image);
  }, [meta.image]);

  return (
    <section className="character-section" aria-label="Dhwani companion mood">
      <div className="character-card" data-emotion={meta.key}>
        <div className="orb-wrap">
          <div className="aura-glow" aria-hidden="true" />
          <div className="character-image-box">
            <img
              src={imgSrc}
              alt={`Dhwani AI Companion — ${meta.label}`}
              className={isSpeaking ? 'speaking' : ''}
              draggable={false}
              onError={() => setImgSrc('/avatars/neutral.jpg')}
            />
          </div>
        </div>

        <div className="companion-meta">
          <span className="emotion-badge" title={`Current mood: ${meta.label}`}>
            <span className="emotion-dot" style={{ background: meta.color }} aria-hidden="true" />
            <span>{meta.label}</span>
          </span>

          <div
            className={`sound-wave ${isSpeaking ? 'active' : ''}`}
            aria-hidden="true"
            title={isSpeaking ? 'Speaking' : 'Idle'}
          >
            <span className="bar" />
            <span className="bar" />
            <span className="bar" />
            <span className="bar" />
            <span className="bar" />
          </div>
        </div>
      </div>
    </section>
  );
}
