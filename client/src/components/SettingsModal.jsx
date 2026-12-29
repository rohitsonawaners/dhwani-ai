import { useState } from 'react';
import { Moon, RotateCcw, Sun, X } from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';
import { useApiKey } from '../context/ApiKeyContext.jsx';

export default function SettingsModal({
  isOpen,
  userName,
  isGroqConnected,
  saveHistoryEnabled,
  conversationCount,
  voices,
  selectedVoiceName,
  activeVoice,
  speechSupported,
  hasIndianVoice,
  micSupported,
  handsFree,
  rate,
  pitch,
  onSaveUserName,
  onToggleSaveHistory,
  onToggleHandsFree,
  onClearAllHistory,
  onOpenApiKey,
  onVoiceChange,
  onRateChange,
  onPitchChange,
  onResetDefaults,
  onClose,
}) {
  const { isDark, toggleTheme } = useTheme();
  const { models, selectedModel, setSelectedModel } = useApiKey();
  const [resetArmed, setResetArmed] = useState(false);
  const [clearArmed, setClearArmed] = useState(false);

  if (!isOpen) return null;

  const handleReset = () => {
    if (!resetArmed) {
      setResetArmed(true);
      return;
    }
    setResetArmed(false);
    onResetDefaults();
  };

  const handleClearHistory = () => {
    if (!clearArmed) {
      setClearArmed(true);
      return;
    }
    setClearArmed(false);
    onClearAllHistory?.();
  };

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setResetArmed(false);
          setClearArmed(false);
          onClose();
        }
      }}
    >
      <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="settingsTitle">
        <div className="modal-header">
          <h2 id="settingsTitle">Settings &amp; Preferences</h2>
          <button
            type="button"
            className="close-btn"
            title="Close settings"
            aria-label="Close settings"
            onClick={() => {
              setResetArmed(false);
              setClearArmed(false);
              onClose();
            }}
          >
            <X size={20} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div className="modal-body">
          <div className="form-group">
            <label htmlFor="userNameInput">Your Name (Conversational Memory)</label>
            <input
              id="userNameInput"
              type="text"
              value={userName}
              placeholder="e.g. Rohit"
              autoComplete="name"
              maxLength={60}
              onChange={(e) => onSaveUserName(e.target.value)}
            />
            <small>Dhwani remembers your name locally to greet you naturally.</small>
          </div>

          <div className="form-notice">
            <strong>Groq API:</strong> {isGroqConnected ? 'Connected' : 'Not connected yet'}.{' '}
            <button
              type="button"
              className="link-btn"
              onClick={() => {
                onClose();
                onOpenApiKey?.();
              }}
            >
              Manage API Key
            </button>
          </div>

          {isGroqConnected && models.length > 0 && (
            <div className="form-group">
              <label htmlFor="settingsModelSelect">Active Groq Model</label>
              <select
                id="settingsModelSelect"
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
              >
                {models.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.id}
                  </option>
                ))}
              </select>
              <small>Models are loaded live from your Groq account.</small>
            </div>
          )}

          <div className="setting-toggle-row">
            <div>
              <div className="setting-title">Appearance</div>
              <small>Currently using {isDark ? 'Dark' : 'Light'} theme</small>
            </div>
            <button
              type="button"
              className="btn btn-secondary btn-with-icon"
              onClick={toggleTheme}
            >
              {isDark ? (
                <>
                  <Sun size={15} strokeWidth={2} aria-hidden="true" />
                  <span>Light Theme</span>
                </>
              ) : (
                <>
                  <Moon size={15} strokeWidth={2} aria-hidden="true" />
                  <span>Dark Theme</span>
                </>
              )}
            </button>
          </div>

          <div className="setting-toggle-row">
            <div>
              <div className="setting-title">Save Chat History Locally</div>
              <small>
                Stores non-sensitive chats in this browser only ({conversationCount} saved). API
                keys are never persisted.
              </small>
            </div>
            <input
              type="checkbox"
              className="toggle-checkbox"
              aria-label="Save chat history in browser"
              checked={saveHistoryEnabled}
              onChange={(e) => onToggleSaveHistory(e.target.checked)}
            />
          </div>

          <div className="setting-toggle-row">
            <div>
              <div className="setting-title">Privacy &amp; Data</div>
              <small>Permanently remove all saved conversations from this browser.</small>
            </div>
            <button
              type="button"
              className="btn btn-reset"
              disabled={conversationCount === 0}
              onClick={handleClearHistory}
            >
              {clearArmed ? 'Confirm Delete All?' : 'Delete All Chats'}
            </button>
          </div>

          <div className="setting-toggle-row">
            <div>
              <div className="setting-title">Hands-Free Voice Mode</div>
              <small>
                {micSupported
                  ? 'Automatically listens after Dhwani finishes speaking. Tap mic or type anytime to interrupt.'
                  : 'Not supported in this browser (try Chrome or Edge).'}
              </small>
            </div>
            <input
              type="checkbox"
              className="toggle-checkbox"
              disabled={!micSupported}
              aria-label="Enable hands-free voice mode"
              checked={handsFree && micSupported}
              onChange={(e) => onToggleHandsFree(e.target.checked)}
            />
          </div>

          <div className="form-notice">
            <strong>Voice Privacy Disclosure:</strong> Browser speech recognition may send your
            microphone audio to your browser vendor&apos;s cloud service (for example, Google or
            Microsoft) to convert speech to text.
          </div>

          <div className="form-group">
            <label htmlFor="voiceSelect">Dhwani&apos;s Voice</label>
            <select
              id="voiceSelect"
              disabled={!speechSupported}
              value={selectedVoiceName}
              onChange={(e) => onVoiceChange(e.target.value)}
            >
              <option value="">Auto-Detect (Indian Female Preferred)</option>
              {voices.map((voice) => {
                const isIndian = /hi-in|en-in|india|hindi/i.test(`${voice.lang} ${voice.name}`);
                return (
                  <option key={voice.name} value={voice.name}>
                    {voice.name} ({voice.lang}){isIndian ? ' — Indian' : ''}
                  </option>
                );
              })}
            </select>
            <small>
              {!speechSupported
                ? 'Speech synthesis is not supported in this browser.'
                : activeVoice
                  ? `Active: ${activeVoice.name} (${activeVoice.lang})`
                  : 'Using browser default speech synthesis'}
              {speechSupported && !hasIndianVoice && voices.length > 0
                ? ' (No Hindi/Indian voice found on this device — using closest fallback.)'
                : ''}
            </small>
          </div>

          <div className="form-row">
            <div className="form-group half">
              <label htmlFor="rateRange">Speed: {rate}x</label>
              <input
                id="rateRange"
                type="range"
                min="0.7"
                max="1.3"
                step="0.05"
                value={rate}
                onChange={(e) => onRateChange(Number.parseFloat(e.target.value))}
              />
            </div>

            <div className="form-group half">
              <label htmlFor="pitchRange">Pitch: {pitch}</label>
              <input
                id="pitchRange"
                type="range"
                min="0.8"
                max="1.3"
                step="0.05"
                value={pitch}
                onChange={(e) => onPitchChange(Number.parseFloat(e.target.value))}
              />
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="btn btn-reset btn-with-icon"
            onClick={handleReset}
          >
            <RotateCcw size={14} strokeWidth={2} aria-hidden="true" />
            <span>{resetArmed ? 'Confirm Reset?' : 'Reset Defaults'}</span>
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setResetArmed(false);
              setClearArmed(false);
              onClose();
            }}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
