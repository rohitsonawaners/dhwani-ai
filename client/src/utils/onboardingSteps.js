export const GROQ_CONSOLE_URL = 'https://console.groq.com/keys';

export const GROQ_SETUP_STEPS = Object.freeze([
  {
    title: 'Get a key',
    detail: 'Open console.groq.com/keys, sign in, and create a Groq API key (starts with gsk_).',
  },
  {
    title: 'Paste it',
    detail: 'Come back here and paste your key into the API key box.',
  },
  {
    title: 'Connect',
    detail: 'Click Connect API to verify your key and start chatting.',
  },
]);

export const BYOK_PRIVACY_SUMMARY =
  'Bring your own Groq API key to chat. By default your key stays in memory for this tab session only and is sent through our stateless Express proxy to Groq.';

export const BYOK_REMEMBER_WARNING =
  'Stores your key in plain text inside this browser (localStorage). Any browser extension or XSS script on this device could read it. Never enable on shared or public computers.';

export const BYOK_BILLING_NOTE =
  'Groq rate limits, free-tier quotas, and billing terms depend on your Groq Cloud account.';
