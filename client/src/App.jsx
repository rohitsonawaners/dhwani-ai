import { useCallback, useEffect, useRef, useState } from 'react';
import Sidebar from './components/Sidebar.jsx';
import TopBar from './components/TopBar.jsx';
import CompanionAvatar from './components/CompanionAvatar.jsx';
import MessageList from './components/MessageList.jsx';
import ChatInput from './components/ChatInput.jsx';
import SettingsModal from './components/SettingsModal.jsx';
import ApiKeyModal from './components/ApiKeyModal.jsx';
import OnboardingScreen from './components/OnboardingScreen.jsx';
import { useApiKey } from './context/ApiKeyContext.jsx';
import { fetchHealth, streamChatRequest } from './services/apiClient.js';
import { useSpeechSynthesis } from './hooks/useSpeechSynthesis.js';
import { useSpeechRecognition } from './hooks/useSpeechRecognition.js';
import { useToast } from './hooks/useToast.js';
import { detectUserName } from './utils/userNameDetect.js';
import {
  createConversationId,
  deleteConversationById,
  sanitizeConversations,
  upsertConversation,
} from './utils/chatHistory.js';
import {
  STORAGE_KEYS,
  readJsonStorage,
  readStorage,
  removeStorage,
  writeJsonStorage,
  writeStorage,
} from './utils/storage.js';

function createMessage(role, content, extra = {}) {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    role,
    content,
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    ...extra,
  };
}

function loadInitialConversations(saveEnabled) {
  if (!saveEnabled) return [];
  const stored = readJsonStorage(STORAGE_KEYS.conversations, null);
  if (Array.isArray(stored)) {
    return sanitizeConversations(stored);
  }
  // One-time migration from legacy single-array history
  const legacy = readJsonStorage(STORAGE_KEYS.chatHistory, null);
  if (Array.isArray(legacy) && legacy.length > 0) {
    const migrated = upsertConversation([], createConversationId(), legacy);
    writeJsonStorage(STORAGE_KEYS.conversations, migrated);
    removeStorage(STORAGE_KEYS.chatHistory);
    return migrated;
  }
  return [];
}

export default function App() {
  const { apiKey, isConnected, selectedModel } = useApiKey();

  const [saveHistoryEnabled, setSaveHistoryEnabled] = useState(
    () => readStorage(STORAGE_KEYS.saveHistory, 'true') !== 'false'
  );
  const [conversations, setConversations] = useState(() =>
    loadInitialConversations(readStorage(STORAGE_KEYS.saveHistory, 'true') !== 'false')
  );
  const [activeConversationId, setActiveConversationId] = useState(() => createConversationId());
  const [messages, setMessages] = useState([]);

  const [backendStatus, setBackendStatus] = useState('checking');
  const [emotion, setEmotion] = useState('neutral');
  const [inputText, setInputText] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showCompanion, setShowCompanion] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth > 1024 : true
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [apiKeyModalOpen, setApiKeyModalOpen] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(true);
  const [clearArmed, setClearArmed] = useState(false);

  const [isMuted, setIsMuted] = useState(() => readStorage(STORAGE_KEYS.muted, 'false') === 'true');
  const [handsFree, setHandsFree] = useState(
    () => readStorage(STORAGE_KEYS.handsFree, 'false') === 'true'
  );
  const [rate, setRate] = useState(() => Number.parseFloat(readStorage(STORAGE_KEYS.rate, '0.9')) || 0.9);
  const [pitch, setPitch] = useState(() => Number.parseFloat(readStorage(STORAGE_KEYS.pitch, '1.0')) || 1.0);
  const [selectedVoiceName, setSelectedVoiceName] = useState(() =>
    readStorage(STORAGE_KEYS.selectedVoice, '')
  );
  const [userName, setUserName] = useState(() => readStorage(STORAGE_KEYS.userName, ''));

  const clearTimerRef = useRef(null);
  const autoListenTimerRef = useRef(null);
  const handsFreeRef = useRef(handsFree);
  handsFreeRef.current = handsFree;
  const inFlightRef = useRef(false);
  const streamAbortRef = useRef(null);
  const { message: toastMsg, visible: toastVisible, showToast } = useToast();

  const speech = useSpeechSynthesis({
    isMuted,
    rate,
    pitch,
    selectedVoiceName,
  });

  // Keep active conversation synced into conversations list (non-sensitive only)
  useEffect(() => {
    const hasRealMessage = messages.some((m) => !m.isError && !m.isStreaming);
    if (!hasRealMessage) return;
    setConversations((prev) => upsertConversation(prev, activeConversationId, messages));
  }, [activeConversationId, messages]);

  // Persist conversations to localStorage only when user preference is enabled
  useEffect(() => {
    if (saveHistoryEnabled) {
      writeJsonStorage(STORAGE_KEYS.conversations, conversations);
    }
  }, [conversations, saveHistoryEnabled]);

  // Keyboard accessibility: Escape closes open overlays/drawers
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (apiKeyModalOpen) setApiKeyModalOpen(false);
      else if (settingsOpen) setSettingsOpen(false);
      else if (sidebarOpen) setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [apiKeyModalOpen, settingsOpen, sidebarOpen]);

  useEffect(() => {
    const controller = new AbortController();
    fetchHealth(controller.signal)
      .then(() => setBackendStatus('online'))
      .catch((err) => {
        if (err?.name !== 'AbortError') setBackendStatus('offline');
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    return () => {
      if (clearTimerRef.current) window.clearTimeout(clearTimerRef.current);
      if (autoListenTimerRef.current) window.clearTimeout(autoListenTimerRef.current);
      streamAbortRef.current?.abort();
    };
  }, []);

  const stopActiveWork = useCallback(() => {
    if (autoListenTimerRef.current) {
      window.clearTimeout(autoListenTimerRef.current);
      autoListenTimerRef.current = null;
    }
    if (streamAbortRef.current) {
      streamAbortRef.current.abort();
      streamAbortRef.current = null;
    }
    speech.stop();
    setIsThinking(false);
    setIsStreaming(false);
    inFlightRef.current = false;
  }, [speech]);

  const handleStopGeneration = useCallback(() => {
    if (streamAbortRef.current) {
      streamAbortRef.current.abort();
      streamAbortRef.current = null;
      showToast('Generation stopped.');
    }
  }, [showToast]);

  const executeChatTurn = useCallback(
    async (text, priorHistory) => {
      if (inFlightRef.current) return;

      if (!isConnected || !apiKey) {
        setApiKeyModalOpen(true);
        showToast('Connect your Groq API key to start chatting.');
        return;
      }

      if (!selectedModel) {
        setApiKeyModalOpen(true);
        showToast('Please select a Groq model first.');
        return;
      }

      inFlightRef.current = true;
      setIsThinking(true);
      setIsStreaming(false);
      setEmotion('thinking');

      const controller = new AbortController();
      streamAbortRef.current = controller;
      let assistantMsgId = null;
      let accumulated = '';
      let detectedLang = null;

      try {
        const finalResult = await streamChatRequest({
          apiKey,
          model: selectedModel,
          message: text,
          history: priorHistory.map(({ role, content }) => ({ role, content })).slice(-12),
          userName,
          signal: controller.signal,
          onMeta: (meta) => {
            detectedLang = meta?.language || null;
          },
          onToken: (token) => {
            if (!token) return;
            accumulated += token;
            if (!assistantMsgId) {
              assistantMsgId = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
              setIsThinking(false);
              setIsStreaming(true);
              setMessages((prev) => [
                ...prev,
                createMessage('assistant', accumulated, {
                  id: assistantMsgId,
                  language: detectedLang,
                  isStreaming: true,
                }),
              ]);
            } else {
              const targetId = assistantMsgId;
              const nextContent = accumulated;
              setMessages((prev) =>
                prev.map((m) => (m.id === targetId ? { ...m, content: nextContent } : m))
              );
            }
          },
          onDone: (doneData) => {
            const finalText = doneData?.content || accumulated;
            const finalEmotion = doneData?.emotion || 'neutral';
            const finalLang = doneData?.language || detectedLang;
            if (assistantMsgId) {
              const targetId = assistantMsgId;
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === targetId
                    ? {
                        ...m,
                        content: finalText,
                        emotion: finalEmotion,
                        language: finalLang,
                        isStreaming: false,
                      }
                    : m
                )
              );
            }
            setEmotion(finalEmotion);
            speech.speak(finalText, finalLang, {
              onEnd: () => {
                if (handsFreeRef.current && micStartRef.current && !inFlightRef.current) {
                  if (autoListenTimerRef.current) window.clearTimeout(autoListenTimerRef.current);
                  autoListenTimerRef.current = window.setTimeout(() => {
                    if (handsFreeRef.current && !inFlightRef.current) {
                      micStartRef.current?.();
                    }
                  }, 350);
                }
              },
            });
          },
        });

        if (!assistantMsgId && finalResult?.content) {
          setMessages((prev) => [
            ...prev,
            createMessage('assistant', finalResult.content, {
              emotion: finalResult.emotion || 'neutral',
              language: finalResult.language || detectedLang,
            }),
          ]);
        }
      } catch (err) {
        if (err?.name === 'AbortError') {
          if (assistantMsgId) {
            const targetId = assistantMsgId;
            setMessages((prev) =>
              prev.map((m) => (m.id === targetId ? { ...m, isStreaming: false } : m))
            );
          }
          setEmotion('neutral');
        } else {
          const friendlyError =
            err?.message || 'Oops! Could not reach Groq API. Please try again.';
          setMessages((prev) => [
            ...prev.filter((m) => m.id !== assistantMsgId),
            createMessage('assistant', friendlyError, {
              emotion: 'caring',
              language: 'english',
              isError: true,
            }),
          ]);
          setEmotion('caring');
          showToast(friendlyError);
        }
      } finally {
        setIsThinking(false);
        setIsStreaming(false);
        streamAbortRef.current = null;
        inFlightRef.current = false;
      }
    },
    [apiKey, isConnected, selectedModel, showToast, speech, userName]
  );

  const handleSend = useCallback(
    (overrideText = null) => {
      const text = (overrideText !== null ? overrideText : inputText).trim();
      if (!text || inFlightRef.current) return;

      if (!isConnected || !apiKey) {
        setApiKeyModalOpen(true);
        showToast('Please connect your Groq API key first.');
        return;
      }

      speech.stop();

      const detected = detectUserName(text);
      if (detected) {
        setUserName(detected);
        writeStorage(STORAGE_KEYS.userName, detected);
      }

      const userMsg = createMessage('user', text);
      const priorHistory = messages.filter((m) => !m.isError && !m.isStreaming);
      setMessages((prev) => [...prev, userMsg]);
      setInputText('');

      executeChatTurn(text, priorHistory);
    },
    [apiKey, executeChatTurn, inputText, isConnected, messages, showToast, speech]
  );

  const handleRegenerate = useCallback(() => {
    if (inFlightRef.current) return;
    const lastUserIndex = messages.map((m) => m.role).lastIndexOf('user');
    if (lastUserIndex === -1) {
      showToast('No previous message to regenerate.');
      return;
    }

    const lastUserText = messages[lastUserIndex].content;
    const historyBeforeLastUser = messages
      .slice(0, lastUserIndex)
      .filter((m) => !m.isError && !m.isStreaming);
    setMessages((prev) => prev.slice(0, lastUserIndex + 1));
    speech.stop();
    executeChatTurn(lastUserText, historyBeforeLastUser);
  }, [executeChatTurn, messages, showToast, speech]);

  const handleNewChat = useCallback(() => {
    stopActiveWork();
    setActiveConversationId(createConversationId());
    setMessages([]);
    setEmotion('neutral');
    showToast('Started a new chat.');
  }, [showToast, stopActiveWork]);

  const handleSelectConversation = useCallback(
    (id) => {
      const found = conversations.find((c) => c.id === id);
      if (!found) return;
      stopActiveWork();
      setActiveConversationId(found.id);
      setMessages(found.messages);
      const lastAssistant = [...found.messages].reverse().find((m) => m.role === 'assistant');
      setEmotion(lastAssistant?.emotion || 'neutral');
    },
    [conversations, stopActiveWork]
  );

  const handleDeleteConversation = useCallback(
    (id) => {
      setConversations((prev) => deleteConversationById(prev, id));
      if (id === activeConversationId) {
        stopActiveWork();
        setActiveConversationId(createConversationId());
        setMessages([]);
        setEmotion('neutral');
      }
      showToast('Conversation deleted.');
    },
    [activeConversationId, showToast, stopActiveWork]
  );

  const handleClearAllHistory = useCallback(() => {
    stopActiveWork();
    setConversations([]);
    setActiveConversationId(createConversationId());
    setMessages([]);
    setEmotion('neutral');
    removeStorage(STORAGE_KEYS.conversations);
    removeStorage(STORAGE_KEYS.chatHistory);
    showToast('All conversation history deleted.');
  }, [showToast, stopActiveWork]);

  const handleToggleSaveHistory = (enabled) => {
    setSaveHistoryEnabled(enabled);
    writeStorage(STORAGE_KEYS.saveHistory, String(enabled));
    if (!enabled) {
      removeStorage(STORAGE_KEYS.conversations);
      removeStorage(STORAGE_KEYS.chatHistory);
      showToast('Local history saving turned off. Stored chats removed.');
    } else {
      writeJsonStorage(STORAGE_KEYS.conversations, conversations);
      showToast('Local history saving enabled (API keys never saved).');
    }
  };

  const micStartRef = useRef(null);

  const mic = useSpeechRecognition({
    onStartSpeech: () => {
      // Interruption / barge-in: stop ongoing speech & cancel pending auto-listen
      if (autoListenTimerRef.current) {
        window.clearTimeout(autoListenTimerRef.current);
        autoListenTimerRef.current = null;
      }
      speech.stop();
      showToast('Listening... Speak now.');
    },
    onTranscript: (transcript) => handleSend(transcript),
    onPermissionDenied: () => {
      if (handsFreeRef.current) {
        setHandsFree(false);
        writeStorage(STORAGE_KEYS.handsFree, 'false');
      }
    },
    onError: (msg) => showToast(msg),
  });

  micStartRef.current = mic.start;

  const handleToggleHandsFree = useCallback(
    (forcedState) => {
      const next = typeof forcedState === 'boolean' ? forcedState : !handsFree;
      if (next && !mic.supported) {
        showToast('Hands-free voice mode is not supported in this browser.');
        return;
      }
      setHandsFree(next);
      writeStorage(STORAGE_KEYS.handsFree, String(next));
      if (next) {
        showToast('Hands-free ON. Browser speech recognition may send audio to a cloud service.');
      } else {
        if (autoListenTimerRef.current) window.clearTimeout(autoListenTimerRef.current);
        mic.stop();
        showToast('Hands-free mode turned off.');
      }
    },
    [handsFree, mic, showToast]
  );

  const handleMicButton = useCallback(() => {
    // Barge-in: interrupt generation or speech immediately when tapping mic
    if (isThinking || isStreaming || speech.isSpeaking) {
      stopActiveWork();
    }
    mic.toggle();
  }, [isStreaming, isThinking, mic, speech.isSpeaking, stopActiveWork]);

  const handleCopy = useCallback(
    async (text) => {
      try {
        await navigator.clipboard.writeText(text);
        showToast('Copied to clipboard!');
      } catch {
        showToast('Could not copy automatically.');
      }
    },
    [showToast]
  );

  const handleToggleMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    writeStorage(STORAGE_KEYS.muted, String(next));
    if (next) {
      speech.stop();
      showToast('Voice muted');
    } else {
      showToast('Voice unmuted');
    }
  };

  const handleClearCurrentChat = () => {
    if (messages.length === 0) {
      showToast('Chat is already empty.');
      return;
    }
    if (!clearArmed) {
      setClearArmed(true);
      showToast('Click trash icon again to clear this chat.');
      if (clearTimerRef.current) window.clearTimeout(clearTimerRef.current);
      clearTimerRef.current = window.setTimeout(() => setClearArmed(false), 3000);
      return;
    }
    setClearArmed(false);
    if (clearTimerRef.current) window.clearTimeout(clearTimerRef.current);
    handleDeleteConversation(activeConversationId);
  };

  const handleResetDefaults = () => {
    setUserName('');
    setRate(0.9);
    setPitch(1.0);
    setSelectedVoiceName('');
    setSaveHistoryEnabled(true);
    removeStorage(STORAGE_KEYS.userName);
    removeStorage(STORAGE_KEYS.rate);
    removeStorage(STORAGE_KEYS.pitch);
    removeStorage(STORAGE_KEYS.avatarPosY);
    removeStorage(STORAGE_KEYS.selectedVoice);
    removeStorage(STORAGE_KEYS.muted);
    removeStorage(STORAGE_KEYS.saveHistory);
    setIsMuted(false);
    showToast('Settings reset to defaults.');
  };

  return (
    <>
      {showOnboarding ? (
        <div className="onboarding-viewport">
          <div className="background-blobs" aria-hidden="true">
            <div className="blob blob-1" />
            <div className="blob blob-2" />
          </div>
          <OnboardingScreen
            onStartChatting={() => setShowOnboarding(false)}
            onPreviewApp={() => {
              setShowOnboarding(false);
              showToast('Preview mode — connect your Groq API key anytime from the top bar.');
            }}
            onToast={showToast}
          />
        </div>
      ) : (
        <div className="workspace">
          <Sidebar
            isOpen={sidebarOpen}
            conversations={conversations}
            activeConversationId={activeConversationId}
            isGroqConnected={isConnected}
            onClose={() => setSidebarOpen(false)}
            onNewChat={handleNewChat}
            onSelectConversation={handleSelectConversation}
            onDeleteConversation={handleDeleteConversation}
            onClearAllHistory={handleClearAllHistory}
            onOpenApiKey={() => setApiKeyModalOpen(true)}
            onOpenGuide={() => setShowOnboarding(true)}
            onOpenSettings={() => setSettingsOpen(true)}
          />

          <div className="chat-shell">
            <TopBar
              backendStatus={backendStatus}
              isGroqConnected={isConnected}
              isMuted={isMuted}
              showCompanion={showCompanion}
              clearArmed={clearArmed}
              onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
              onOpenApiKey={() => setApiKeyModalOpen(true)}
              onToggleCompanion={() => setShowCompanion((prev) => !prev)}
              onToggleMute={handleToggleMute}
              onClearClick={handleClearCurrentChat}
            />

            <div className="workspace-body">
              <div className="chat-column">
                <MessageList
                  messages={messages}
                  userName={userName}
                  isThinking={isThinking}
                  isGroqConnected={isConnected}
                  showEmptyHero={messages.length === 0 && !isThinking}
                  onPickPrompt={(text) => handleSend(text)}
                  onOpenApiKey={() => setApiKeyModalOpen(true)}
                  onReplay={(text, lang) => speech.speak(text, lang)}
                  onCopy={handleCopy}
                  onRegenerate={handleRegenerate}
                />

                <div className="composer-wrap">
                  <ChatInput
                    value={inputText}
                    disabled={isThinking || isStreaming}
                    isGenerating={isThinking || isStreaming}
                    micSupported={mic.supported}
                    micStatus={mic.status}
                    handsFree={handsFree}
                    onChange={setInputText}
                    onSend={() => handleSend()}
                    onStop={handleStopGeneration}
                    onToggleMic={handleMicButton}
                    onToggleHandsFree={() => handleToggleHandsFree()}
                  />
                  <div className="composer-disclaimer">
                    Your Groq key stays in memory by default (stateless proxy). Browser voice input
                    may send audio to a cloud service.
                  </div>
                </div>
              </div>

              {showCompanion && (
                <aside className="companion-rail" aria-label="Dhwani companion reaction">
                  <CompanionAvatar emotion={emotion} isSpeaking={speech.isSpeaking} />
                  <p className="companion-rail-note">
                    {userName ? `Chatting with ${userName}` : 'Your multilingual AI companion'}
                  </p>
                </aside>
              )}
            </div>
          </div>
        </div>
      )}

      <ApiKeyModal
        isOpen={apiKeyModalOpen}
        onClose={() => setApiKeyModalOpen(false)}
        onOpenGuide={() => setShowOnboarding(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onToast={showToast}
      />

      <SettingsModal
        isOpen={settingsOpen}
        userName={userName}
        isGroqConnected={isConnected}
        saveHistoryEnabled={saveHistoryEnabled}
        conversationCount={conversations.length}
        voices={speech.voices}
        selectedVoiceName={selectedVoiceName}
        activeVoice={speech.activeVoice}
        speechSupported={speech.supported}
        hasIndianVoice={speech.hasIndianVoice}
        micSupported={mic.supported}
        handsFree={handsFree}
        rate={rate}
        pitch={pitch}
        onSaveUserName={(val) => {
          setUserName(val);
          writeStorage(STORAGE_KEYS.userName, val.trim());
        }}
        onToggleSaveHistory={handleToggleSaveHistory}
        onToggleHandsFree={(val) => handleToggleHandsFree(val)}
        onClearAllHistory={handleClearAllHistory}
        onOpenApiKey={() => setApiKeyModalOpen(true)}
        onVoiceChange={(val) => {
          setSelectedVoiceName(val);
          writeStorage(STORAGE_KEYS.selectedVoice, val);
        }}
        onRateChange={(val) => {
          setRate(val);
          writeStorage(STORAGE_KEYS.rate, String(val));
        }}
        onPitchChange={(val) => {
          setPitch(val);
          writeStorage(STORAGE_KEYS.pitch, String(val));
        }}
        onResetDefaults={handleResetDefaults}
        onClose={() => setSettingsOpen(false)}
      />

      <div className={`toast ${toastVisible ? 'show' : ''}`} role="status" aria-live="polite">
        {toastMsg}
      </div>
    </>
  );
}
