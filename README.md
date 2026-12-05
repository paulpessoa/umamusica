**English** | [Português](README.pt-BR.md)

# 🎵 1Música — your words, turned into a song

A mobile-first web app where an AI interviewer collects a real story, writes the lyrics and produces a personalized song for **R$ 1.00 via Pix** (or free through referrals).

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-24-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Postgres_%2B_Storage-3FCF8E?logo=supabase&logoColor=white)
![Playwright](https://img.shields.io/badge/Playwright-tests-2EAD33?logo=playwright&logoColor=white)

<div align="center">
  <a href="https://umamusica.vercel.app/" target="_blank">
    <img src="assets/demo-umamusica.gif" alt="1Música demo" width="1280" height="607">
  </a>
  <p><em>Click the image to open the app</em></p>
</div>

## Live demo

| What | Where |
|---|---|
| Web app (Vercel) | [umamusica.vercel.app](https://umamusica.vercel.app) |
| API | Deployed to Render from [`render.yaml`](render.yaml) (Dockerfile, `railway.toml` and `nixpacks.toml` are also kept) |
| Legacy endpoints from the previous README | API on Cloud Run: [umamusica-369350924489.us-east1.run.app](https://umamusica-369350924489.us-east1.run.app) · AI Studio preview: [ais-dev-…run.app](https://ais-dev-nnhg6xmwqtqe6av4j4tmgt-511413117051.us-east1.run.app/) |

## About / Problem

A personalized song is a memorable gift, but hiring a composer is expensive and slow, and generic AI music tools expect you to write a good prompt yourself. 1Música flips that around: a friendly chat (text or voice) asks the right questions — who the song is for, nicknames, inside jokes, key memories — and turns the answers into lyrics and an audio track. The price is deliberately symbolic (R$ 1.00), and the current growth model is "one friend, one song": invite a friend and both of you get a free song (see [`docs/MODELO-UM-AMIGO-UMA-MUSICA.md`](docs/MODELO-UM-AMIGO-UMA-MUSICA.md)).

## Features

- **Passwordless login** — 6-digit e-mail OTP plus a one-click magic link, 5-minute expiry, max 5 attempts per code, in-memory rate limit on `/api/send-otp`.
- **AI interview chat** — Groq (`llama-3.1-8b-instant`) as primary model with Gemini (`gemini-2.0-flash-lite`) as automatic fallback. The model can render quick-reply buttons through an `[OPCOES: ...]` marker and calls a `save_user_name` tool (function calling) to remember how the user wants to be called. Transcripts are stored server-side in `chat_sessions`.
- **Voice messages** — WhatsApp-style recording (`MediaRecorder`) transcribed in Portuguese with Groq Whisper `whisper-large-v3`.
- **Pix checkout** — free credit is consumed atomically first; otherwise the order waits in `pending_payment` and the Pix QR code / copy-paste code is generated on demand through the Mercado Pago API (R$ 1.00, 10-minute expiry, idempotency key). Coupons and "use my free song" are also supported.
- **Reliable payment confirmation** — Mercado Pago webhook with HMAC signature check, payment re-fetched from Mercado Pago before settling, plus a reconciliation job on boot (and an admin endpoint) for webhooks missed while the free-tier server was asleep. The UI polls the order every 3 s.
- **Lyrics review before audio** — after payment the API drafts title, style, tempo, vibe and lyrics; the user can edit them before the (paid) audio generation runs on Google Lyria. Generation is asynchronous (HTTP 202 + polling).
- **Failure handling** — safety-filter blocks move the order to `failed_safety` so the user can rewrite the lyrics; other failures refund the Pix automatically via the Mercado Pago refunds API and return free credits/coupon uses. A reaper retries orders stuck in `processing` and alerts the admin.
- **Delivery & sharing** — e-mail with listen/download links, public share page `/musica/:id` for completed songs, WhatsApp share, audio streamed through the API (with HTTP range support) so storage URLs are never exposed, and a persistent mini player.
- **Referral program** — `/convite/:code` links with masked referrer e-mail; invited user and referrer each get one free song (referrer capped at 5 per month).
- **Account management** — profile name, purchase and chat history, delete song/chat with a reason, soft-delete account with reactivation on next login and hard delete after 30 days.
- **Cost control & admin** — every AI call is logged in `cost_logs`; a per-user daily AI cost cap (default R$ 0.05) blocks the chat with a friendly message; `/admin/custos` shows cost vs revenue, cost per song and a funnel (chats → checkouts → completed → failed).
- **Ops on a free tier** — the frontend wakes the API before the first request (`waitForBackend()`), a GitHub Actions job pings `/api/health` every 10 minutes, and the server e-mails the admin on errors and on an abnormal daily failure rate.

## Tech stack

| Layer | Tech | Why |
|---|---|---|
| Frontend | React 19, TypeScript, Vite 6, React Router 7 | SPA with fast builds; served by Vite middleware inside Express in development |
| Styling & motion | Tailwind CSS v4 (`@tailwindcss/vite`), `motion` (Framer Motion), `lucide-react` | Utility-first styling without a config file, smooth chat/loader animations, consistent icon set |
| Backend | Node.js 24, Express 4 (`server.ts`), bundled with esbuild to `dist/server.cjs` | One small deployable file for Render/containers |
| Database & files | Supabase Postgres + Storage (service-role key, server only) | Managed Postgres with RPCs for atomic credit/coupon updates and a private `songs` bucket |
| Auth | Custom `users` table + `session_token` (not Supabase Auth) | Full control over OTP, sessions and referral data (see [`AGENTS.md`](AGENTS.md)) |
| Conversational AI | Groq `llama-3.1-8b-instant` → Gemini `gemini-2.0-flash-lite` fallback (`@google/genai`) | Low cost per turn and resilience when one provider runs out of quota |
| Speech-to-text | Groq Whisper `whisper-large-v3` | Voice messages in Portuguese |
| Music generation | Google Lyria (`lyria-3-pro-preview`) | Sung audio from lyrics + style prompt |
| Payments | Mercado Pago Pix REST API | Pix is the default instant payment method in Brazil |
| E-mail | Brevo transactional API | OTP, delivery, refund and admin alert e-mails over HTTPS |
| Tests | Playwright | E2E/smoke tests with mocked API routes |
| CI/CD & hosting | GitHub Actions, Vercel (frontend), Render Blueprint (API) | Typecheck + build gate before Render deploys; zero-cost hosting |

## Architecture

```mermaid
flowchart LR
  U["User (mobile browser)"] --> FE["React SPA on Vercel"]
  FE -->|"REST /api"| API["Express API (server.ts)"]
  API --> DB[("Supabase Postgres")]
  API --> ST[("Supabase Storage: songs")]
  API --> LLM["Groq Llama 3.1 / Gemini fallback"]
  API --> STT["Groq Whisper"]
  API --> LY["Google Lyria"]
  API --> MP["Mercado Pago Pix"]
  MP -->|"webhook"| API
  API --> BR["Brevo e-mail"]
  GH["GitHub Actions keep-alive"] -->|"GET /api/health"| API
```

Full diagrams (components, user flows, sequence diagrams for OTP, Pix and the AI chat agent, data model and order state machine): [`docs/architecture.md`](docs/architecture.md).

## Getting started

### Prerequisites

- Node.js 24 (see [`.nvmrc`](.nvmrc))
- A Supabase project. **Note:** only part of the schema is versioned in [`supabase/migrations/`](supabase/migrations) (AI usage, chat sessions, credit RPCs and a few columns). The base tables (`users`, `orders`, `otp_codes`, `coupons`, `feedback`, `cost_logs`, `error_logs`, `cache_kv`) are not in the repo yet — [`docs/architecture.md`](docs/architecture.md#data-model) lists the columns the code expects.
- API keys for Groq and/or Gemini, Mercado Pago (optional locally) and Brevo (optional locally — in development the OTP is printed to the server console).

### Install

```bash
npm install
cp .env.example .env   # then fill in the values
```

### Environment variables

| Name | Used by | Notes |
|---|---|---|
| `GEMINI_API_KEY` | API | Gemini fallback model and Lyria music generation |
| `GROQ_API_KEY` | API | Primary chat model and Whisper. Not in `.env.example`, listed in `render.yaml` |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | API | Server-only, never exposed to the browser |
| `ML_TOKEN` (or `ML_TOKEN_TEST`) | API | Mercado Pago access token |
| `MP_WEBHOOK_SECRET` (or `ML_WEBHOOK_SECRET`) | API | Webhook signature validation. Not in `.env.example` |
| `BREVO_API_KEY`, `BREVO_SENDER_EMAIL` | API | Transactional e-mail. `BREVO_API_KEY` is not in `.env.example` |
| `FRONTEND_URL`, `API_URL` (`APP_URL` fallback) | API | Magic links, e-mail links and CORS |
| `VITE_API_URL` | Frontend build | Backend base URL; empty = same origin |
| `ADMIN_EMAILS`, `ADMIN_DASHBOARD_KEY` | API | Admin access to `/admin/custos` and `/api/admin/*` |
| `RATE_LIMIT_ENABLED`, `DAILY_AI_COST_LIMIT_BRL`, `USD_TO_BRL`, `WHISPER_COST_PER_CALL_BRL` | API | Daily AI cost cap per user |
| `GROQ_INPUT_COST_USD`, `GROQ_OUTPUT_COST_USD`, `GEMINI_INPUT_COST_USD`, `GEMINI_OUTPUT_COST_USD`, `LYRIA_API_COST` | API | Prices used for cost estimates |
| `ALLOW_SIMULATED_PAYMENT` | API | Must be exactly `true` to enable `/simulate-payment` |
| `FREE_SONGS_REAL_AUDIO` | API | `false` makes referral songs use the demo MP3 instead of Lyria |
| `FAILURE_RATE_ALERT_THRESHOLD` | API | Failed-order ratio (24 h) that triggers an admin e-mail |
| `PORT`, `NODE_ENV` | API | Defaults: `3000`, development mode with Vite middleware |

`.env.example` also contains `SMTP_HOST`, `SMTP_PORT`, `SMTP_API_KEY` and `ML_P_KEY`, which `server.ts` does not currently read.

### Run, build, test

```bash
npm run dev       # tsx watch server.ts — API + Vite dev middleware on http://localhost:3000
npm run lint      # tsc --noEmit (type check)
npm run build     # vite build + esbuild bundle of the API (dist/server.cjs)
npm run build:server  # API bundle only (what Render builds)
npm start         # node dist/server.cjs
npm test          # playwright test
```

Playwright starts `npm run dev` automatically unless `PLAYWRIGHT_BASE_URL` is set. `tests/login.spec.ts` targets the production URL by default and mocks the API routes; CI runs it as a non-blocking smoke test after the typecheck/build job.

## Project structure

```text
.
├── server.ts               # Express API: auth, chat, payments, generation, admin, background jobs
├── src/
│   ├── App.tsx             # Routes and route guards
│   ├── pages/              # Home, Login, Menu, MySongs, Friends, Invite, AdminCosts, FAQ, legal pages
│   ├── components/         # ChatSection, CheckoutSection, SuccessSection, players, modals, MobileFrame
│   ├── contexts/           # AuthContext (session in localStorage), PlayerContext (global audio player)
│   ├── lib/api.ts          # apiFetch + backend wake-up helpers
│   ├── types.ts            # Shared types (order status, chat message, song metadata)
│   └── theme-colors.ts     # Brand palette and SVG color helpers
├── supabase/migrations/    # Versioned SQL (partial schema, RPCs)
├── tests/                  # Playwright specs
├── public/                 # favicon, OG image, demo MP3s
├── docs/                   # Architecture, design system, improvement plan, growth model, marketing kit
├── .github/workflows/      # CI gate + smoke test, keep-alive ping
└── render.yaml             # Render Blueprint for the API
```

## Documentation

- [Architecture](docs/architecture.md) — components, user flows, sequence diagrams, data model, decisions
- [Design system](docs/design-system.md) — colors, typography, components, accessibility
- [Improvement plan (PT)](docs/PLANO-MELHORIAS.md) — prioritized technical backlog (P0–P3) with diagnosis and acceptance criteria
- [Growth model "Um amigo, uma música" (PT)](docs/MODELO-UM-AMIGO-UMA-MUSICA.md) — referral economics and risks
- [Marketing kit (PT)](docs/marketing/README.md) — campaign posts, images and generator
- [AGENTS.md (PT)](AGENTS.md) — conventions, auth model and deploy notes

## Roadmap

From [`docs/PLANO-MELHORIAS.md`](docs/PLANO-MELHORIAS.md), [`docs/MODELO-UM-AMIGO-UMA-MUSICA.md`](docs/MODELO-UM-AMIGO-UMA-MUSICA.md) and the previous README:

- [x] Real audio generation (Google Lyria)
- [x] Mercado Pago webhook with signature validation and reconciliation
- [ ] Split `server.ts` into `routes/` and `services/` to enable unit tests
- [ ] Route every request through `apiFetch` (central 401 handling)
- [ ] Version the full database schema in `supabase/migrations/`
- [ ] Validate the R$ 0.05 daily AI cap against real costs in `/admin/custos`
- [ ] Anti-farming for referrals (credit the referrer only after the friend's first song, or block disposable e-mail domains)
- [ ] Background playback / playlists and a public feed of shared songs

## License

No license file has been added yet, so the code is not licensed for reuse by default.

## Author

**Paul Pessoa** — Frontend Engineer, Brazil
[GitHub](https://github.com/paulpessoa) · [LinkedIn](https://linkedin.com/in/paulmspessoa)
