import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { validateGroqKey } from '../services/apiClient.js';
import {
  deleteOptInDeviceKey,
  readOptInDeviceKey,
  saveOptInDeviceKey,
} from '../utils/storage.js';

const ApiKeyContext = createContext(null);

/**
 * BYOK API key store.
 * - Default: memory-only (cleared on disconnect, refresh, or closing the tab).
 * - Opt-in: if the user explicitly enables "Remember on this device", the key is
 *   saved in browser localStorage until they uncheck it or click "Delete saved key".
 */
export function ApiKeyProvider({ children }) {
  const [apiKey, setApiKey] = useState('');
  const [models, setModels] = useState([]);
  const [selectedModel, setSelectedModel] = useState('');
  const [connectionStatus, setConnectionStatus] = useState('disconnected'); // disconnected | connecting | connected | error
  const [connectionError, setConnectionError] = useState('');
  const [rememberOnDevice, setRememberOnDevice] = useState(() => Boolean(readOptInDeviceKey()));
  const [hasSavedKey, setHasSavedKey] = useState(() => Boolean(readOptInDeviceKey()));

  const disconnect = useCallback((options = {}) => {
    const { forgetSaved = false } = options;
    setApiKey('');
    setModels([]);
    setSelectedModel('');
    setConnectionStatus('disconnected');
    setConnectionError('');
    if (forgetSaved) {
      deleteOptInDeviceKey();
      setHasSavedKey(false);
      setRememberOnDevice(false);
    }
  }, []);

  const deleteSavedKey = useCallback(() => {
    deleteOptInDeviceKey();
    setHasSavedKey(false);
    setRememberOnDevice(false);
  }, []);

  const connect = useCallback(
    async (rawKey, { remember = rememberOnDevice } = {}) => {
      const trimmed = String(rawKey || '').trim();
      if (!trimmed) {
        setConnectionStatus('error');
        setConnectionError('Please enter your Groq API key (starts with gsk_).');
        return { ok: false, error: 'Please enter your Groq API key (starts with gsk_).' };
      }

      setConnectionStatus('connecting');
      setConnectionError('');

      try {
        const data = await validateGroqKey(trimmed);
        const list = Array.isArray(data?.models) ? data.models : [];
        const fallbackModel = data?.defaultModel || list[0]?.id || '';

        setApiKey(trimmed);
        setModels(list);
        setSelectedModel((prev) => (list.some((m) => m.id === prev) ? prev : fallbackModel));
        setConnectionStatus('connected');

        if (remember) {
          saveOptInDeviceKey(trimmed);
          setRememberOnDevice(true);
          setHasSavedKey(true);
        } else {
          deleteOptInDeviceKey();
          setRememberOnDevice(false);
          setHasSavedKey(false);
        }

        return { ok: true, models: list, defaultModel: fallbackModel };
      } catch (err) {
        setApiKey('');
        setModels([]);
        setSelectedModel('');
        setConnectionStatus('error');
        const msg = err?.message || 'Could not connect to Groq API.';
        setConnectionError(msg);
        return { ok: false, error: msg };
      }
    },
    [rememberOnDevice]
  );

  const toggleRememberOnDevice = useCallback(
    (enabled) => {
      setRememberOnDevice(enabled);
      if (!enabled) {
        deleteOptInDeviceKey();
        setHasSavedKey(false);
      } else if (apiKey) {
        saveOptInDeviceKey(apiKey);
        setHasSavedKey(true);
      }
    },
    [apiKey]
  );

  // Auto-restore only when the user previously opted in to "Remember on this device"
  useEffect(() => {
    const saved = readOptInDeviceKey();
    if (!saved) return;
    connect(saved, { remember: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Wipe runtime memory on exit (saved copy persists only if user opted in)
  useEffect(() => {
    const clearOnExit = () => {
      setApiKey('');
    };
    window.addEventListener('pagehide', clearOnExit);
    window.addEventListener('beforeunload', clearOnExit);
    return () => {
      window.removeEventListener('pagehide', clearOnExit);
      window.removeEventListener('beforeunload', clearOnExit);
    };
  }, []);

  const value = {
    apiKey,
    models,
    selectedModel,
    isConnected: connectionStatus === 'connected' && Boolean(apiKey),
    isConnecting: connectionStatus === 'connecting',
    connectionStatus,
    connectionError,
    rememberOnDevice,
    hasSavedKey,
    connect,
    disconnect,
    deleteSavedKey,
    toggleRememberOnDevice,
    setSelectedModel,
    clearError: () => setConnectionError(''),
  };

  return <ApiKeyContext.Provider value={value}>{children}</ApiKeyContext.Provider>;
}

export function useApiKey() {
  const ctx = useContext(ApiKeyContext);
  if (!ctx) {
    throw new Error('useApiKey must be used inside ApiKeyProvider');
  }
  return ctx;
}
