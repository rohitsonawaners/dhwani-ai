import { useState } from 'react';
import {
  ArrowRight,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
} from 'lucide-react';
import { useApiKey } from '../context/ApiKeyContext.jsx';
import { CompanionPortrait } from './CompanionAvatar.jsx';
import {
  BYOK_BILLING_NOTE,
  BYOK_PRIVACY_SUMMARY,
  BYOK_REMEMBER_WARNING,
  GROQ_CONSOLE_URL,
  GROQ_SETUP_STEPS,
} from '../utils/onboardingSteps.js';

export default function OnboardingScreen({ onStartChatting, onPreviewApp, onToast }) {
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

  const handleConnect = async (e) => {
    e.preventDefault();
    const res = await connect(draftKey, { remember: rememberOnDevice });
    if (res.ok) {
      setDraftKey('');
      setShowKey(false);
      onToast?.('Connected to Groq.');
    }
  };

  return (
    <main className="onboarding-shell" aria-label="Welcome to Dhwani AI">
      <div className="onboarding-card">
        <section className="onboarding-panel onboarding-guide">
          <div className="onboarding-brand">
            <CompanionPortrait emotion="happy" size={58} className="onboarding-avatar" />
            <div>
              <h1 className="onboarding-title">Dhwani AI</h1>
              <p className="onboarding-tagline">A More Human Way to Talk to AI</p>
            </div>
          </div>

          <p className="onboarding-intro">{BYOK_PRIVACY_SUMMARY}</p>

          <div className="onboarding-badge-row">
            <span className="mini-pill">No Login</span>
            <span className="mini-pill">No Database</span>
            <span className="mini-pill">Groq BYOK</span>
          </div>

          <h2 className="onboarding-heading">Connect in 3 Simple Steps</h2>
          <ol className="setup-steps">
            {GROQ_SETUP_STEPS.map((step, index) => (
              <li key={step.title}>
                <span className="step-num" aria-hidden="true">{index + 1}</span>
                <div className="step-copy">
                  <strong>{step.title}</strong>
                  <span>{step.detail}</span>
                </div>
              </li>
            ))}
          </ol>

          <a
            href={GROQ_CONSOLE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-console-link"
            title="Open Groq Console API Keys in a new tab"
          >
            <KeyRound size={15} strokeWidth={2} aria-hidden="true" />
            <span>Get Groq API Key</span>
            <ExternalLink size={14} strokeWidth={2} aria-hidden="true" />
          </a>
        </section>

        <section className="onboarding-panel onboarding-connect">
          <h2 className="onboarding-heading">Paste Your Key</h2>

          <div
            className={`key-status-banner ${isConnected ? 'connected' : connectionError ? 'error' : ''}`}
            role="status"
            aria-live="polite"
          >
            <span className="status-dot" aria-hidden="true" />
            <span>
              {isConnecting
                ? 'Validating your Groq API key...'
                : isConnected
                  ? 'Connected'
                  : 'Not connected'}
            </span>
          </div>

          {!isConnected ? (
            <form className="onboarding-form" onSubmit={handleConnect}>
              <div className="form-group">
                <label htmlFor="onboardingApiKey">Groq API Key</label>
                <div className="input-with-toggle">
                  <input
                    id="onboardingApiKey"
                    type={showKey ? 'text' : 'password'}
                    value={draftKey}
                    placeholder="Paste your Groq key (gsk_...)"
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
                  className="btn btn-reset onboarding-primary-btn"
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

              <button
                type="submit"
                className="btn btn-primary onboarding-primary-btn"
                disabled={isConnecting || !draftKey.trim()}
              >
                {isConnecting ? 'Connecting...' : 'Connect API'}
              </button>

              <button
                type="button"
                className="btn btn-secondary onboarding-primary-btn"
                onClick={onPreviewApp}
              >
                Explore Dhwani AI First
              </button>
            </form>
          ) : (
            <div className="onboarding-form">
              <p className="onboarding-intro">
                Your Groq API key is connected. You can switch models anytime inside Settings.
              </p>

              <button
                type="button"
                className="btn btn-primary onboarding-primary-btn btn-with-icon"
                onClick={onStartChatting}
              >
                <span>Start Chatting</span>
                <ArrowRight size={16} strokeWidth={2} aria-hidden="true" />
              </button>

              <button
                type="button"
                className="btn btn-reset onboarding-primary-btn"
                onClick={() => disconnect({ forgetSaved: true })}
              >
                Disconnect &amp; Change Key
              </button>
            </div>
          )}

          <div className="privacy-box">
            <h3>Privacy &amp; Usage</h3>
            <p>
              By default, your key stays in browser memory only and is cleared when you close or
              refresh this tab. Requests pass through our stateless Express proxy to Groq and are
              never logged or stored on any server or database. Only if you opt in to{' '}
              <strong>Remember key on this device</strong> is it saved in this browser&apos;s{' '}
              <code>localStorage</code> until deleted.
            </p>
            <p className="billing-note">{BYOK_BILLING_NOTE}</p>
          </div>
        </section>
      </div>
    </main>
  );
}
