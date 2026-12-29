const FORBIDDEN_KEY_PATTERN = /(api[-_]?key|secret|token|credential|password)/i;

function assertSafeKey(key) {
  if (FORBIDDEN_KEY_PATTERN.test(key)) {
    throw new Error(`Refusing to persist sensitive key "${key}" in browser storage.`);
  }
}

export function readStorage(key, fallback = '') {
  assertSafeKey(key);
  try {
    const value = window.localStorage.getItem(key);
    return value !== null ? value : fallback;
  } catch {
    return fallback;
  }
}

export function writeStorage(key, value) {
  assertSafeKey(key);
  try {
    if (value === null || value === undefined || value === '') {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, String(value));
    }
  } catch {
    // Graceful degradation when storage is blocked or full
  }
}

export function removeStorage(key) {
  assertSafeKey(key);
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage access errors
  }
}

export function readJsonStorage(key, fallback) {
  assertSafeKey(key);
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function writeJsonStorage(key, value) {
  assertSafeKey(key);
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota/access errors
  }
}

export const STORAGE_KEYS = Object.freeze({
  muted: 'dhwani_muted',
  rate: 'dhwani_rate',
  pitch: 'dhwani_pitch',
  selectedVoice: 'dhwani_selected_voice',
  avatarPosY: 'dhwani_avatar_pos_y',
  userName: 'dhwani_user_name',
  chatHistory: 'dhwani_chat_history',
  conversations: 'dhwani_conversations',
  saveHistory: 'dhwani_save_history',
  theme: 'dhwani_theme',
  handsFree: 'dhwani_hands_free',
});

// Explicit opt-in device key storage (ONLY used when the user checks "Remember on this device").
// Kept strictly separate from writeStorage() so no other code path can accidentally persist secrets.
const OPT_IN_KEY_NAME = 'dhwani_device_api_key';

export function readOptInDeviceKey() {
  try {
    return window.localStorage.getItem(OPT_IN_KEY_NAME) || '';
  } catch {
    return '';
  }
}

export function saveOptInDeviceKey(apiKey) {
  const trimmed = String(apiKey || '').trim();
  if (!trimmed) return;
  try {
    window.localStorage.setItem(OPT_IN_KEY_NAME, trimmed);
  } catch {
    // Ignore blocked/full storage
  }
}

export function deleteOptInDeviceKey() {
  try {
    window.localStorage.removeItem(OPT_IN_KEY_NAME);
  } catch {
    // Ignore storage access errors
  }
}
