import { useEffect, useRef } from 'react';
import {
  Copy,
  KeyRound,
  RefreshCw,
  Volume2,
} from 'lucide-react';
import MarkdownMessage from './MarkdownMessage.jsx';
import { CompanionPortrait } from './CompanionAvatar.jsx';
import { QUICK_PROMPTS } from '../utils/emotionMap.js';

export default function MessageList({
  messages,
  userName,
  isThinking,
  isGroqConnected,
  showEmptyHero,
  onPickPrompt,
  onOpenApiKey,
  onReplay,
  onCopy,
  onRegenerate,
}) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isThinking]);

  const canRegenerate = messages.some((m) => m.role === 'user');

  return (
    <main className="chat-stream" role="log" aria-live="polite" aria-label="Conversation history">
      <div className="chat-inner">
        {showEmptyHero && (
          <section className="empty-hero" aria-label="Welcome to Dhwani AI">
            <CompanionPortrait emotion="happy" size={82} className="hero-avatar" />
            <h1 className="hero-title">
              {userName ? `Hey ${userName}, how can we chat today?` : 'Meet Dhwani AI'}
            </h1>
            <p className="hero-subtitle">
              A warm, multilingual AI companion supporting English, Hindi, and Hinglish — powered by
              your own Groq API key.
            </p>
            {!isGroqConnected && (
              <button
                type="button"
                className="btn btn-primary btn-with-icon"
                onClick={onOpenApiKey}
              >
                <KeyRound size={15} strokeWidth={2} aria-hidden="true" />
                <span>Connect Groq API Key</span>
              </button>
            )}
            <div className="prompt-grid" aria-label="Suggested prompts">
              {QUICK_PROMPTS.map((item) => (
                <button
                  key={item.text}
                  type="button"
                  className="prompt-card"
                  onClick={() => onPickPrompt(item.text)}
                >
                  <span className="prompt-card-title">{item.label}</span>
                  <span className="prompt-card-sub">{item.text}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {!showEmptyHero &&
          messages.map((msg, idx) => {
            const isUser = msg.role === 'user';
            const isLastAssistant = !isUser && idx === messages.length - 1;

            return (
              <article
                key={msg.id}
                className={`msg-row ${isUser ? 'msg-user-row' : 'msg-ai-row'}`}
              >
                {!isUser && (
                  <div className="msg-avatar" aria-hidden="true">
                    <CompanionPortrait emotion={msg.emotion || 'neutral'} size={28} />
                  </div>
                )}

                <div className={`msg-bubble ${isUser ? 'msg-user' : 'msg-ai'} ${msg.isError ? 'msg-error' : ''}`}>
                  <div className="msg-sender">{isUser ? userName || 'You' : 'Dhwani AI'}</div>

                  {isUser ? (
                    <div className="msg-plain">{msg.content}</div>
                  ) : (
                    <MarkdownMessage content={msg.content} />
                  )}

                  <div className="msg-meta">
                    <span className="msg-time">{msg.time || 'Just now'}</span>
                    {!isUser && (
                      <button
                        type="button"
                        className="action-mini-btn"
                        title="Speak again"
                        aria-label="Speak message again"
                        onClick={() => onReplay(msg.content, msg.language)}
                      >
                        <Volume2 size={14} strokeWidth={2} aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      className="action-mini-btn"
                      title="Copy message"
                      aria-label="Copy message text"
                      onClick={() => onCopy(msg.content)}
                    >
                      <Copy size={14} strokeWidth={2} aria-hidden="true" />
                    </button>
                    {isLastAssistant && canRegenerate && !msg.isStreaming && (
                      <button
                        type="button"
                        className="action-mini-btn"
                        title="Regenerate response"
                        aria-label="Regenerate response"
                        onClick={onRegenerate}
                      >
                        <RefreshCw size={14} strokeWidth={2} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}

        {isThinking && (
          <article className="msg-row msg-ai-row">
            <div className="msg-avatar" aria-hidden="true">
              <CompanionPortrait emotion="thinking" size={28} />
            </div>
            <div className="msg-bubble msg-ai">
              <div className="msg-sender">Dhwani AI</div>
              <div className="typing-row-inner">
                <div className="typing-dots" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                </div>
                <span className="typing-label">Dhwani is thinking...</span>
              </div>
            </div>
          </article>
        )}

        <div ref={bottomRef} />
      </div>
    </main>
  );
}
