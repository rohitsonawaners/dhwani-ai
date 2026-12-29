import {
  Menu,
  Sparkles,
  Volume2,
  VolumeX,
  Trash2,
  Check,
} from 'lucide-react';

export default function TopBar({
  backendStatus,
  isGroqConnected,
  isMuted,
  showCompanion,
  clearArmed,
  onToggleSidebar,
  onOpenApiKey,
  onToggleCompanion,
  onToggleMute,
  onClearClick,
}) {
  const pillText =
    backendStatus === 'offline'
      ? 'Server Offline'
      : backendStatus === 'checking'
        ? 'Checking...'
        : isGroqConnected
          ? 'Connected'
          : 'Connect API Key';

  const pillState =
    backendStatus === 'offline'
      ? 'offline'
      : backendStatus === 'checking' || !isGroqConnected
        ? 'warning'
        : 'online';

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          type="button"
          className="icon-btn menu-btn"
          title="Open navigation menu"
          aria-label="Open navigation menu"
          onClick={onToggleSidebar}
        >
          <Menu size={18} strokeWidth={2} aria-hidden="true" />
        </button>

        <button
          type="button"
          className={`model-status-pill ${pillState}`}
          onClick={onOpenApiKey}
          title={isGroqConnected ? 'API key connected — click to manage' : 'Connect your Groq API key'}
          aria-label={`API status: ${pillText}. Click to manage API key.`}
        >
          <span className="status-dot" aria-hidden="true" />
          <span className="pill-label">{pillText}</span>
        </button>
      </div>

      <div className="topbar-actions">
        <button
          type="button"
          className={`icon-btn ${showCompanion ? 'active' : ''}`}
          aria-pressed={showCompanion}
          onClick={onToggleCompanion}
          title={showCompanion ? 'Hide companion panel' : 'Show companion panel'}
          aria-label={showCompanion ? 'Hide companion panel' : 'Show companion panel'}
        >
          <Sparkles size={17} strokeWidth={2} aria-hidden="true" />
        </button>

        <button
          type="button"
          className="icon-btn"
          aria-pressed={isMuted}
          onClick={onToggleMute}
          title={isMuted ? 'Unmute voice' : 'Mute voice'}
          aria-label={isMuted ? 'Unmute voice' : 'Mute voice'}
        >
          {isMuted ? (
            <VolumeX size={17} strokeWidth={2} aria-hidden="true" />
          ) : (
            <Volume2 size={17} strokeWidth={2} aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          className={`icon-btn ${clearArmed ? 'confirm-armed' : ''}`}
          onClick={onClearClick}
          title={clearArmed ? 'Click again to clear this chat' : 'Clear this chat'}
          aria-label={clearArmed ? 'Confirm clear this chat' : 'Clear this chat'}
        >
          {clearArmed ? (
            <Check size={17} strokeWidth={2.2} aria-hidden="true" />
          ) : (
            <Trash2 size={17} strokeWidth={2} aria-hidden="true" />
          )}
        </button>
      </div>
    </header>
  );
}
