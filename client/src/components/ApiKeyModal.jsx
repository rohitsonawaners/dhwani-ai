import { useState } from 'react';
import { Eye, EyeOff, X } from 'lucide-react';
import { useApiKey } from '../context/ApiKeyContext.jsx';
import { BYOK_REMEMBER_WARNING } from '../utils/onboardingSteps.js';

export default function ApiKeyModal({ isOpen, onClose, onOpenGuide, onOpenSettings, onToast }) {
  const {
    isConnected,
    isConnecting,
    connectionError,
    rememberOnDevice,
    hasSavedKey,
    connect,
    disconnect,
    deleteSavedKey,
    toggleRememberOnDevice,
    clearError,
  } = useApiKey();

  const [draftKey, setDraftKey] = useState('');
  const [showKey, setShowKey] = useState(false);

  if (!isOpen) return null;

  const handleConnect = async (e) => {
    e.preventDefault();
    const res = await connect(draftKey, { remember: rememberOnDevice });
    if (res.ok) {
      setDraftKey('');
      setShowKey(false);
      onToast?.('Connected to Groq.');
    }
  };

  const handleDisconnect = () => {
    disconnect({ forgetSaved: true });
    setDraftKey('');
    setShowKey(false);
    onToast?.('Groq API key disconnected and cleared.');
  };

  const handleClearInput = () => {
    setDraftKey('');
    clearError();
  };

  return (
    <div
      className="modal-overlay"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="apiKeyTitle">
        <div className="modal-header">
          <h2 id="apiKeyTitle">Groq API Key</h2>
          <button
            type="button"
            className="close-btn"
            title="Close API key settings"
            aria-label="Close API key settings"
            onClick={onClose}
          >
            <X size={20} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <form className="modal-body" onSubmit={handleConnect}>
          <div className={`key-status-banner ${isConnected ? 'connected' : connectionError ? 'error' : ''}`}>
            <span className="status-dot" aria-hidden="true" />
            <span>
              {isConnecting
                ? 'Validating your Groq API key...'
                : isConnected
                  ? 'Connected'
                  : 'Not connected — add your Groq API key (gsk_...)'}
            </span>
          </div>

          <div className="form-group">
            <label htmlFor="groqApiKeyInput">
              {isConnected ? 'Replace Groq API Key' : 'Groq API Key'}
            </label>
            <div className="input-with-toggle">
              <input
                id="groqApiKeyInput"
                type={showKey ? 'text' : 'password'}
                value={draftKey}
                placeholder={isConnected ? 'Enter a new gsk_... key to replace' : 'Paste your Groq API key (gsk_...)'}
                autoComplete="off"
                spellCheck={false}
                onChange={(e) => {
                  setDraftKey(e.target.value);
                  if (connectionError) clearError();
                }}
              />
              <button
                type="button"
                className="text-toggle-btn icon-inline-btn"
                title={showKey ? 'Hide API key' : 'Show API key'}
                aria-label={showKey ? 'Hide API key' : 'Show API key'}
                onClick={() => setShowKey((prev) => !prev)}
              >
                {showKey ? (
                  <EyeOff size={16} strokeWidth={2} aria-hidden="true" />
                ) : (
                  <Eye size={16} strokeWidth={2} aria-hidden="true" />
                )}
              </button>
            </div>
            <small>
              Kept in memory by default and sent per request through our stateless Express proxy to
              Groq. Never stored on a server, database, cookies, or logs.
            </small>
          </div>

          <label className="remember-key-row">
            <input
              type="checkbox"
              className="toggle-checkbox"
              checked={rememberOnDevice}
              onChange={(e) => toggleRememberOnDevice(e.target.checked)}
            />
            <span>Remember key on this device (optional)</span>
          </label>

          {rememberOnDevice && (
            <p className="warning-note">{BYOK_REMEMBER_WARNING}</p>
          )}

          {hasSavedKey && (
            <button
              type="button"
              className="btn btn-reset"
              onClick={() => {
                deleteSavedKey();
                onToast?.('Saved key deleted from this browser.');
              }}
            >
              Delete Saved Key
            </button>
          )}

          {connectionError && (
            <div className="inline-error-box" role="alert">
              {connectionError}
            </div>
          )}

          {isConnected && onOpenSettings && (
            <div className="form-notice">
              Want to change the active Groq model?{' '}
              <button
                type="button"
                className="link-btn"
                onClick={() => {
                  onClose();
                  onOpenSettings();
                }}
              >
                Open Settings
              </button>
            </div>
          )}

          <div className="form-notice">
            Rate limits, quotas, and usage terms depend on your{' '}
            <a
              href="https://console.groq.com/keys"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-link"
            >
              Groq Console
            </a>{' '}
            account.
          </div>

          <div className="key-actions-row">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isConnecting || !draftKey.trim()}
            >
              {isConnecting ? 'Connecting...' : isConnected ? 'Replace API Key' : 'Connect API'}
            </button>

            {draftKey && (
              <button type="button" className="btn btn-secondary" onClick={handleClearInput}>
                Clear Input
              </button>
            )}

            {isConnected && (
              <button type="button" className="btn btn-reset" onClick={handleDisconnect}>
                Disconnect API
              </button>
            )}

            {onOpenGuide && (
              <button
                type="button"
                className="link-btn"
                style={{ marginLeft: 'auto', fontSize: '12px' }}
                onClick={() => {
                  onClose();
                  onOpenGuide();
                }}
              >
                Setup Guide
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
