# Dhwani AI

> **"A More Human Way to Talk to AI"**  
> A public, no-login, database-free **AI companion** for English, Hindi, and Hinglish chat and voice — built with **React 19 + Vite**, **Node.js + Express**, and **Groq BYOK** (Bring Your Own API Key).

---

## Screenshots

| Onboarding (3 Steps) | Desktop — Dark Theme |
| :---: | :---: |
| ![Dhwani AI Onboarding](docs/screenshots/onboarding.png) | ![Dhwani AI Desktop Dark](docs/screenshots/desktop-dark.png) |

| Desktop — Light Theme | Mobile — Dark Theme (`390×844`) |
| :---: | :---: |
| ![Dhwani AI Desktop Light](docs/screenshots/desktop-light.png) | ![Dhwani AI Mobile Dark](docs/screenshots/mobile-dark.png) |

---

## Features

- **No Login, No Database** — Open the site, bring your own Groq API key (`gsk_...`), and start chatting immediately.
- **3-Step Onboarding** — Get a key → Paste it → Connect (with a direct link to Groq Console).
- **Multilingual Companion** — Mirrors **English**, **Hindi (Devanagari)**, and **Hinglish** naturally with consistent feminine Hindi/Hinglish grammar (*"Main sun rahi hoon, sunaiye!"*).
- **Real-Time SSE Streaming & Stop Generation** — Responses stream live token-by-token and can be aborted cleanly at any time.
- **8-Emotion Companion System** — `happy`, `playful`, `surprised`, `thinking`, `caring`, `sad`, `calm`, and `neutral` moods with animated aura, 5-bar equalizer, and matching modest `1024×1024` Dhwani portraits (`thinking` currently uses `neutral.jpg`).
- **Voice Output (TTS) & Voice Input (STT)** — Language-aware speech synthesis, tap-to-speak microphone input, opt-in **Hands-Free Mode** (`Auto`), and barge-in interruption.
- **Distress & Self-Harm Support** — Responds compassionately with real crisis helplines (India Tele-MANAS `14416` / `1-800-891-4416`, Vandrevala Foundation `9999 666 555`, international `https://findahelpline.com/`, and emergency `112`).
- **Safe Markdown & Code Blocks** — Renders GFM tables, lists, and code blocks with per-block **Copy Code** buttons via `react-markdown` (`skipHtml`, strict URL scheme allowlist — no raw HTML execution).
- **Local Multi-Chat History (Optional)** — Save, switch, delete, or clear conversations in browser `localStorage` with an opt-in/opt-out toggle.
- **Responsive Dark & Light Themes** — Tested across `360px`, `390px`, `768px`, and `1440px` with safe-area support and a single-row mobile companion bar.
- **Uniform Iconography** — Consistent `lucide-react` SVG icons with tooltips and ARIA labels.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| Frontend | React 19, Vite 6, ES Modules, CSS custom properties, `lucide-react`, `react-markdown` + `remark-gfm` |
| Backend | Node.js (≥ 20), Express 4, ES Modules (`helmet`, `cors`, `express-rate-limit`, `dotenv`) |
| AI Provider | Groq OpenAI-compatible API (`https://api.groq.com/openai/v1`) via user-supplied BYOK |
| Testing | Vitest 4, Supertest, Playwright |
| Database / Auth | **None** |

---

## Architecture

```text
Browser (React + Vite)
  ├── API key held in React memory by default (opt-in localStorage with warning)
  ├── Optional non-sensitive chat history in localStorage (no database)
  └── Web Speech API (TTS / optional STT)
          │
          │  HTTPS + X-API-Key header + SSE stream
          ▼
Stateless Express Proxy (server/)
  ├── Helmet headers, strict CORS, rate limits, 100 KB payload cap
  ├── Redacted logging (keys & Bearer tokens stripped)
  ├── Language / emotion detection & feminine Hinglish system prompt
  ├── Crisis / distress helpline responder
  └── Forwards per request to https://api.groq.com/openai/v1
          │
          ▼
Groq Cloud API (user's own account & quotas)
```

---

## Folder Structure

```text
.
├── client/                  # React + Vite frontend
│   ├── e2e/                 # Playwright end-to-end tests
│   ├── public/avatars/      # Modest character expression portraits (1024×1024)
│   ├── src/
│   │   ├── components/      # Sidebar, TopBar, CompanionAvatar, MessageList, ChatInput, modals, Onboarding
│   │   ├── context/         # ApiKeyContext, ThemeContext
│   │   ├── hooks/           # useSpeechSynthesis, useSpeechRecognition, useToast
│   │   ├── services/        # apiClient.js (Fetch + SSE parser)
│   │   ├── styles/          # Design system & responsive breakpoints
│   │   ├── utils/           # chatHistory, emotionMap, languageDetect, onboardingSteps, storage
│   │   └── __tests__/       # Vitest unit tests
│   ├── netlify.toml         # Netlify build, SPA redirects, security headers
│   ├── vercel.json          # Vercel SPA rewrites & security headers
│   └── playwright.config.js
├── server/                  # Stateless Express backend proxy
│   ├── config/env.js
│   ├── controllers/         # healthController, chatController, groqController
│   ├── middleware/          # security, validate, errorHandler
│   ├── routes/api.js
│   ├── services/groqService.js
│   ├── utils/               # languageDetect, emotionDetect, promptBuilder, safetySupport, groqErrors, logger
│   └── __tests__/           # Vitest + Supertest integration & security tests
├── docs/screenshots/        # README screenshots (relative paths)
├── scripts/dev.mjs          # Starts server + client together locally
├── render.yaml              # Render free-tier Blueprint config
├── .env.example
└── package.json
```

---

## Local Development Setup

### Prerequisites
- Node.js `>= 20.0.0`
- npm `>= 10.0.0`

### Install & Run

```bash
# 1. Install dependencies for server and client
npm run install:all

# 2. (Optional) Copy env templates for local customization
cp server/.env.example server/.env
cp client/.env.example client/.env

# 3. Start both Express (port 5000) and Vite (port 5173)
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## Environment Variables

### Backend (`server/.env`)

| Variable | Default (Dev) | Notes |
| :--- | :--- | :--- |
| `NODE_ENV` | `development` | Set `production` on Render |
| `PORT` | `5000` | Server port |
| `HOST` | `127.0.0.1` (`0.0.0.0` in prod) | Bind address |
| `CLIENT_ORIGIN` | `http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174` | **Required in production** (exact frontend origin, comma-separated; no `*`) |
| `TRUST_PROXY` | `false` | Set `true` behind Render / reverse proxy |
| `RATE_LIMIT_WINDOW_MS` | `60000` | Rate limit window in ms |
| `RATE_LIMIT_MAX` | `60` | Base cap (`/api` `60/min`, `/api/chat` `30/min`, `/api/groq/validate` `20/min`) |
| `JSON_BODY_LIMIT` | `100kb` | Express JSON payload limit |
| `GROQ_API_BASE_URL` | `https://api.groq.com/openai/v1` | Upstream Groq endpoint |
| `GROQ_TIMEOUT_MS` | `120000` | Upstream request timeout |

### Frontend (`client/.env`)

| Variable | Default | Notes |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | *(empty — uses Vite `/api` proxy)* | Set to your deployed backend URL (e.g., `https://your-backend.onrender.com`) with **no trailing slash**. Never put API keys in `VITE_*` variables. |

---

## Getting a Groq API Key

1. Visit <https://console.groq.com/keys> and sign in or create an account.
2. Create a new API key (starts with `gsk_`).
3. Paste it into Dhwani AI and click **Connect API**.

> Rate limits, free-tier quotas, and billing terms depend on your Groq Cloud account.

---

## Security & Privacy

- **Memory-only by default:** Your API key lives in React state for the current tab session and is cleared on disconnect, refresh, or closing the tab.
- **Optional opt-in persistence:** Checking **Remember key on this device** stores the key in plain text in browser `localStorage` with an explicit warning about XSS / browser extensions / shared computers. A **Delete Saved Key** button removes it immediately.
- **Stateless proxy:** Requests pass through the Express server per request via the `X-API-Key` header (query-string and body API keys are rejected with `400`). Keys are never written to disk, cookies, databases, or logs.
- **Log & error redaction:** Server logging runs through `sanitizeLogMessage()` to strip `gsk_...` and `Bearer ...` tokens. Stack traces are never returned to clients.
- **Voice privacy disclosure:** Browser Speech Recognition (`SpeechRecognition` / `webkitSpeechRecognition`) may send microphone audio to your browser vendor's cloud service (e.g., Google or Microsoft).
- **XSS safety:** AI responses render with `react-markdown` (`skipHtml`) and an explicit `http:` / `https:` / `mailto:` link allowlist.
- **No app claims 100% security:** Always use HTTPS in production and avoid enabling "Remember key on this device" on shared machines.

---

## Testing

```bash
# Backend unit, security, safety & mocked Groq SSE tests
npm run test:server

# Frontend unit tests
npm run test:client

# Frontend production build
npm run build

# Playwright E2E tests (mocked API + responsive sweep)
npm run test:e2e
```

---

## Deployment (Free-Tier Ready)

### Backend — Render
1. Push this repository to GitHub.
2. In [Render](https://render.com/), create a **Blueprint** (auto-detects `render.yaml`) or a **Web Service** with root directory `server`, build command `npm install`, start command `npm start`, and health check `/api/health`.
3. Set `CLIENT_ORIGIN` to your deployed frontend URL (e.g., `https://your-app.netlify.app`).

### Frontend — Netlify (or Vercel)
1. Import this repository in [Netlify](https://www.netlify.com/) (or [Vercel](https://vercel.com/)).
2. Set base/root directory to `client`, build command `npm run build`, publish directory `dist`.
3. Set environment variable `VITE_API_BASE_URL` to your Render backend URL (no trailing slash).

### Known Free-Tier Limitations & Verification Note
- **Render free-tier sleep:** Inactive backends sleep after ~15 minutes; the first request after idle may take 30–60 seconds to wake up.
- **Live SSE streaming on hosts:** Express sets `Content-Type: text/event-stream`, `Cache-Control: no-cache, no-transform`, and `X-Accel-Buffering: no`. End-to-end streaming on live Render/Netlify/Vercel hosts has **not yet been verified** in this repository and should be checked immediately after deploying.

---

## License

MIT License.
