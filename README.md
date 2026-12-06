# 1Música

English · [Português](README.pt-BR.md)

Web app that turns a personal story into an AI generated song. The user tells the story in a chat (typed or by voice), reviews the lyrics and receives the audio. A song costs R$ 1,00 paid with Pix, or uses a free credit earned by inviting a friend. It is meant for people who want to give someone a song as a present. The interface is in Brazilian Portuguese.

Live: https://umamusica.vercel.app · [System design](docs/SYSTEM_DESIGN.md)

| Home (desktop) | Home (mobile) | Login (mobile) |
|:---:|:---:|:---:|
| <img src="docs/screenshots/home-desktop.png" alt="Home page on desktop" width="520"> | <img src="docs/screenshots/home-mobile.png" alt="Home page on mobile" width="180"> | <img src="docs/screenshots/login-mobile.png" alt="E-mail login on mobile" width="180"> |

<details>
<summary>Recorded demo of the chat and profile screens (local environment)</summary>

![Chat interview and profile screen](assets/demo-umamusica.gif)

</details>

## Features

- Chat interview that collects names, memories and style, with voice messages transcribed by Whisper on Groq.
- Lyrics draft that the user can edit before the audio is generated.
- Audio generation with Google Lyria. Coupon and simulated orders receive a sample file instead.
- Pix payment through Mercado Pago, with webhook and reconciliation of pending payments.
- Referral credits ("one friend, one song") and coupons.
- Passwordless login with a 6 digit code sent by e-mail (Brevo).
- Shareable page for finished songs.
- Daily AI cost cap per user and an admin cost dashboard (`/admin/custos`).

## Stack

React 19, Vite 6, TypeScript, Tailwind CSS 4, React Router, Express 4, Supabase (Postgres and Storage), Groq, Google GenAI (Gemini and Lyria), Mercado Pago, Brevo, Playwright. Frontend on Vercel; the backend has a Render blueprint (`render.yaml`).

## Running locally

Requirements: Node.js 24 (see `.nvmrc`) and a Supabase project.

```bash
npm install
cp .env.example .env
npm run dev        # http://localhost:3000, API and Vite in one process
```

Main variables:

| Variable | Used for |
|---|---|
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Database and storage (server only) |
| `GROQ_API_KEY`, `GEMINI_API_KEY` | Chat, transcription, lyrics and audio |
| `ML_TOKEN`, `MP_WEBHOOK_SECRET` | Pix payments and webhook signature |
| `BREVO_API_KEY`, `BREVO_SENDER_EMAIL` | Login codes and delivery e-mails |
| `ADMIN_EMAILS` | Admin recipients and dashboard access; no default |
| `FRONTEND_URL`, `API_URL`, `VITE_API_URL` | Links, CORS and API address |

The repository does not contain the full database schema: `supabase/migrations/` only holds incremental changes, so a new environment cannot be created from scratch with it.

## Checks

```bash
npm run lint       # tsc --noEmit
npm run build
npm test           # Playwright, needs browsers installed
```

CI runs the type check and the build on pull requests and on `main`.

## Status and next steps

The site is published. The full flow depends on external services and was not exercised while writing this document. Next:

- Version the full database schema.
- Split `server.ts` (a single file with all routes and jobs) into routes and services.
- Stop storing request headers in the error log.
- Add tests below the end to end level.

Backlog and history of fixes: [docs/PLANO-MELHORIAS.md](docs/PLANO-MELHORIAS.md) (in Portuguese). Referral model: [docs/MODELO-UM-AMIGO-UMA-MUSICA.md](docs/MODELO-UM-AMIGO-UMA-MUSICA.md).
