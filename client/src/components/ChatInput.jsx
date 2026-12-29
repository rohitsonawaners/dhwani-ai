import { useRef } from 'react';
import { Mic, MicOff, SendHorizontal, Square } from 'lucide-react';

export default function ChatInput({
  value,
  disabled,
  isGenerating,
  micSupported,
  micStatus,
  handsFree,
  onChange,
  onSend,
  onStop,
  onToggleMic,
  onToggleHandsFree,
}) {
  const textareaRef = useRef(null);

  const resize = (el) => {
    if (!el) return;
    el.style.height = 'auto';
    const nextHeight = Math.min(Math.max(el.scrollHeight, 44), 110);
    el.style.height = `${nextHeight}px`;
    el.style.overflowY = el.scrollHeight > 110 ? 'auto' : 'hidden';
  };

  const handleInput = (e) => {
    onChange(e.target.value);
    resize(e.target);
  };

  const triggerSend = () => {
    if (!value.trim() || disabled) return;
    onSend();
    if (textareaRef.current) {
      textareaRef.current.style.height = '44px';
      textareaRef.current.style.overflowY = 'hidden';
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      triggerSend();
    }
  };

  return (
    <footer className="input-box">
      <div className="mic-wrapper">
        <button
          type="button"
          className={`mic-btn ${micStatus === 'listening' ? 'recording' : ''} ${!micSupported ? 'unsupported' : ''} ${handsFree ? 'hands-free-active' : ''}`}
          title={
            !micSupported
              ? 'Voice input not supported in this browser (try Chrome or Edge)'
              : micStatus === 'listening'
                ? 'Stop listening'
                : handsFree
                  ? 'Hands-free active — tap to interrupt and speak'
                  : 'Start voice input (may send audio to browser cloud service)'
          }
          aria-label={micStatus === 'listening' ? 'Stop voice input' : 'Start voice input'}
          aria-pressed={micStatus === 'listening'}
          onClick={onToggleMic}
        >
          {micStatus === 'listening' ? (
            <MicOff size={18} strokeWidth={2} aria-hidden="true" />
          ) : (
            <Mic size={18} strokeWidth={2} aria-hidden="true" />
          )}
        </button>
        <span
          className={`mic-status-label ${micStatus !== 'idle' ? 'show' : ''} ${micStatus === 'processing' ? 'processing' : ''}`}
          role="status"
          aria-live="polite"
        >
          {micStatus === 'listening' ? 'Listening...' : micStatus === 'processing' ? 'Understanding...' : ''}
        </span>
      </div>

      {micSupported && (
        <button
          type="button"
          className={`hands-free-chip ${handsFree ? 'active' : ''}`}
          title="Toggle hands-free voice loop (auto-listens after Dhwani finishes speaking)"
          aria-label="Toggle hands-free voice mode"
          aria-pressed={handsFree}
          onClick={onToggleHandsFree}
        >
          {handsFree ? 'Auto ON' : 'Auto'}
        </button>
      )}

      <div className="input-field-wrapper">
        <textarea
          ref={textareaRef}
          rows={1}
          value={value}
          placeholder="Message Dhwani..."
          title="Type your message. Press Enter to send, Shift+Enter for a new line."
          aria-label="Message text"
          autoComplete="off"
          onChange={handleInput}
          onKeyDown={handleKeyDown}
        />
      </div>

      {isGenerating ? (
        <button
          type="button"
          className="send-btn stop-btn"
          onClick={onStop}
          title="Stop generating response"
          aria-label="Stop generating response"
        >
          <span>Stop</span>
          <Square size={14} fill="currentColor" strokeWidth={0} aria-hidden="true" />
        </button>
      ) : (
        <button
          type="button"
          className="send-btn"
          disabled={disabled || !value.trim()}
          onClick={triggerSend}
          title="Send message"
          aria-label="Send message"
        >
          <span>Send</span>
          <SendHorizontal size={16} strokeWidth={2.2} aria-hidden="true" />
        </button>
      )}
    </footer>
  );
}
