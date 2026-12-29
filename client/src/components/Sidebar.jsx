import { useState } from 'react';
import {
  Plus,
  X,
  KeyRound,
  BookOpen,
  Settings,
  Sun,
  Moon,
  Trash2,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';
import { CompanionPortrait } from './CompanionAvatar.jsx';

export default function Sidebar({
  isOpen,
  conversations,
  activeConversationId,
  isGroqConnected,
  onClose,
  onNewChat,
  onSelectConversation,
  onDeleteConversation,
  onClearAllHistory,
  onOpenApiKey,
  onOpenGuide,
  onOpenSettings,
}) {
  const { isDark, toggleTheme } = useTheme();
  const [clearAllArmed, setClearAllArmed] = useState(false);

  const handleAction = (fn) => {
    fn?.();
    onClose?.();
  };

  const handleClearAll = () => {
    if (!clearAllArmed) {
      setClearAllArmed(true);
      window.setTimeout(() => setClearAllArmed(false), 3000);
      return;
    }
    setClearAllArmed(false);
    onClearAllHistory?.();
  };

  return (
    <>
      {isOpen && (
        <div
          className="sidebar-backdrop"
          aria-hidden="true"
          onClick={onClose}
        />
      )}

      <aside className={`sidebar ${isOpen ? 'open' : ''}`} aria-label="Primary navigation">
        <div className="sidebar-header">
          <div className="brand-lockup">
            <CompanionPortrait emotion="happy" size={36} className="brand-logo" />
            <div>
              <div className="brand-name">Dhwani AI</div>
              <div className="brand-sub">AI Companion</div>
            </div>
          </div>

          <button
            type="button"
            className="sidebar-close-btn"
            title="Close navigation menu"
            aria-label="Close navigation menu"
            onClick={onClose}
          >
            <X size={20} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          className="new-chat-btn"
          title="Start a new conversation"
          aria-label="New chat"
          onClick={() => handleAction(onNewChat)}
        >
          <Plus size={16} strokeWidth={2.2} aria-hidden="true" />
          <span>New Chat</span>
        </button>

        <div className="sidebar-section">
          <div className="sidebar-section-header">
            <span className="sidebar-section-label">Recent Chats</span>
            {conversations.length > 0 && (
              <button
                type="button"
                className={`clear-all-mini-btn ${clearAllArmed ? 'armed' : ''}`}
                onClick={handleClearAll}
                title={clearAllArmed ? 'Click again to delete all chats' : 'Clear all conversation history'}
                aria-label={clearAllArmed ? 'Confirm delete all conversations' : 'Clear all conversation history'}
              >
                {clearAllArmed ? 'Confirm?' : 'Clear all'}
              </button>
            )}
          </div>

          {conversations.length === 0 ? (
            <p className="sidebar-hint">
              Your conversations appear here. History stays in your browser only — no database, no
              keys saved by default.
            </p>
          ) : (
            <ul className="history-list" aria-label="Saved conversations">
              {conversations.map((conv) => {
                const isActive = conv.id === activeConversationId;
                return (
                  <li key={conv.id} className={`history-item ${isActive ? 'active' : ''}`}>
                    <button
                      type="button"
                      className="history-select-btn"
                      aria-current={isActive ? 'true' : undefined}
                      title={conv.title}
                      onClick={() => handleAction(() => onSelectConversation(conv.id))}
                    >
                      <span className="session-dot" aria-hidden="true" />
                      <span className="session-title">{conv.title}</span>
                    </button>
                    <button
                      type="button"
                      className="history-delete-btn"
                      aria-label={`Delete conversation: ${conv.title}`}
                      title="Delete conversation"
                      onClick={() => onDeleteConversation(conv.id)}
                    >
                      <Trash2 size={14} strokeWidth={2} aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <nav className="sidebar-footer-nav" aria-label="App controls">
          <button
            type="button"
            className="nav-item-btn"
            title="Connect or disconnect your Groq API key"
            onClick={() => handleAction(onOpenApiKey)}
          >
            <KeyRound size={16} strokeWidth={2} aria-hidden="true" />
            <span className="nav-text">API Key</span>
            <span
              className={`nav-status-dot ${isGroqConnected ? 'online' : ''}`}
              title={isGroqConnected ? 'Connected' : 'Not connected'}
              aria-hidden="true"
            />
          </button>

          <button
            type="button"
            className="nav-item-btn"
            title="Open 3-step setup guide"
            onClick={() => handleAction(onOpenGuide)}
          >
            <BookOpen size={16} strokeWidth={2} aria-hidden="true" />
            <span className="nav-text">Setup Guide</span>
          </button>

          <button
            type="button"
            className="nav-item-btn"
            title="Open model, voice, and privacy settings"
            onClick={() => handleAction(onOpenSettings)}
          >
            <Settings size={16} strokeWidth={2} aria-hidden="true" />
            <span className="nav-text">Settings</span>
          </button>

          <button
            type="button"
            className="nav-item-btn"
            title={`Switch to ${isDark ? 'light' : 'dark'} theme`}
            aria-label={`Switch to ${isDark ? 'light' : 'dark'} theme`}
            onClick={toggleTheme}
          >
            {isDark ? (
              <Sun size={16} strokeWidth={2} aria-hidden="true" />
            ) : (
              <Moon size={16} strokeWidth={2} aria-hidden="true" />
            )}
            <span className="nav-text">{isDark ? 'Light Theme' : 'Dark Theme'}</span>
          </button>
        </nav>
      </aside>
    </>
  );
}
