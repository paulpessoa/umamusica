# System design: 1Música

Describes what the code in this repository does.

## Problem and user

A person wants to give someone a personalized song. They do not need to write lyrics or know music: they answer an interview, check the lyrics and get an audio file and a link to share.

## End to end flow

```mermaid
flowchart LR
  U[User] --> Web[React SPA on Vercel]
  Web -->|Bearer session token| API[Express API<br/>server.ts]
  API --> DB[(Supabase Postgres)]
  API --> Storage[(Storage bucket songs)]
  API -->|chat, transcription| Groq
  API -->|fallback| Gemini
  API -->|audio| Lyria
  API -->|create Pix, check payment| MP[Mercado Pago]
  MP -->|webhook| API
  API -->|login code, delivery, alerts| Brevo
```

One action, from payment to song:

1. `POST /api/checkout` builds an order from the stored chat session. If the user has a free credit it is consumed atomically (`consume_free_song`) and the order is `paid`; otherwise it is `pending_payment`.
2. `POST /api/orders/:id/generate-pix` creates the Pix charge, using the order id as idempotency key.
3. The webhook (or reconciliation on boot or by admin) queries Mercado Pago and moves the order from `pending_payment` to `paid` with a conditional update.
4. The lyrics draft is composed and the order goes to `lyrics_review`.
5. `POST /api/orders/:id/generate` locks the order as `processing`, answers 202 and generates the audio in the background.
6. The file is stored in the `songs` bucket, the order becomes `completed` and an e-mail with the links is sent. The browser follows the status by polling.

## Data

| Table | Content | Writer |
|---|---|---|
| `users` | E-mail, name, session token, referral code, free credits, status | API |
| `otp_codes` | Login codes with expiry and attempts | API |
| `chat_sessions` | Interview transcript | API |
| `orders` | Transcript, lyrics and metadata, payment, status, audio path | API |
| `coupons` | Code, usage and limits | API through RPCs |
| `cost_logs`, `ai_usage_daily`, `rate_limit_events` | AI cost and blocks | API |
| `feedback`, `error_logs` | Feedback and error tickets | API |

The API also reads a `cache_kv` table. All access goes through the server with the service role key. Only incremental migrations are versioned; they enable row level security on `ai_usage_daily` and `rate_limit_events`. The policies of the other tables cannot be verified from this repository.

## Decisions

| Decision | Rejected alternative | Why | Cost accepted |
|---|---|---|---|
| Custom e-mail code login with a session token in `users` | Supabase Auth | Passwordless flow with full control of the user table (`AGENTS.md`) | Auth security is maintained in this code; one active session per user |
| Only the server talks to the database | Client with RLS policies | One place for rules and secrets | Every route has to check ownership (`loadOwnedOrder`) |
| Lyrics review before audio | Generate audio right after payment | The user fixes the text before the expensive step | One more step in the flow |
| Background generation with `setImmediate` and a reaper | Job queue and worker | No extra infrastructure | Work in memory is lost on restart; recovery waits for the reaper |
| Groq first, Gemini as fallback (`PREFER_GROQ`) | Single provider | Keeps chat running when one fails; the code comment says it is provisional | Two request formats to keep |
| Sample audio for coupon and simulated orders | Always call Lyria | No generation cost on unpaid paths; referral credits use Lyria unless `FREE_SONGS_REAL_AUDIO=false` | Those orders do not get a unique song |
| Static frontend apart from the API, with a wake up check | One server for both | The page loads while a sleeping backend starts (`src/lib/api.ts`) | CORS and two deploys; a scheduled ping keeps the API awake |

## Paradigms and patterns

| Style | Where |
|---|---|
| Declarative UI | `src/pages/`, `src/components/` |
| Context providers for shared state | `src/contexts/AuthContext.tsx`, `src/contexts/PlayerContext.tsx` |
| Middleware pipeline | `server.ts` (`enforceAICostLimit`, `rateLimit`) |
| State machine over order status, with conditional updates | `server.ts` (checkout, generate, settle, reaper) |
| Event driven: webhook and periodic jobs | `server.ts` (webhook, reaper, trash cleanup, failure rate monitor) |
| Atomic operations in the database | `supabase/migrations/20260926_add_credit_rpcs.sql` |
| Provider fallback and function calling | `server.ts` (`generateContentWithFallback`, `save_user_name`) |

## Security

- Authentication: 6 digit code with expiry and up to 5 attempts per code; `send-otp` has an in-memory rate limit; the session token is rotated at login and kept in `localStorage`.
- Authorization: order routes check the owner. Admin routes accept `ADMIN_DASHBOARD_KEY` (constant time comparison) or a session of an address listed in `ADMIN_EMAILS`.
- Payments: the webhook only triggers a lookup at Mercado Pago; status and minimum amount are checked there. Simulated payment answers 404 unless `ALLOW_SIMULATED_PAYMENT=true`.
- Finished songs are readable by anyone who has the order id; e-mail and payment fields are omitted.
- Account deletion is soft, with permanent removal after 30 days.
- Weak points:
  - `logErrorAndNotify` stores request headers and body in `error_logs`, which can include session tokens and personal stories.
  - The webhook signature is checked only when the secret and both headers are present.
  - The download route also accepts the session token in the query string.
  - CORS accepts any `*.vercel.app` and `*.up.railway.app` origin.
  - Login codes are stored in plain text.
  - Analytics (Microsoft Clarity) loads from the cookie banner; see `src/components/CookieBanner.tsx`.

## Operation and cost

Frontend on Vercel (`vercel.json`). API as a Render service (`render.yaml`), deployed after CI passes, kept awake by `.github/workflows/keep-alive.yml`. `Dockerfile`, `railway.toml`, `nixpacks.toml` and `.railway/` remain from other hosting options.

The Pix price is R$ 1,00. The code assumes R$ 0,20 per generated song (`LYRIA_API_COST`) and caps pre-payment AI spend per user per day (`DAILY_AI_COST_LIMIT_BRL`). Failures create a ticket in `error_logs` and an e-mail to the admins; a monitor alerts when the failure rate of the last 24 h passes a threshold.

## Limits and scale

With ten times more use, in likely order: provider quotas and concurrent audio generation inside the web process; in-memory rate limits and timers that assume a single instance; the single instance on a free plan. `POST /api/orders/:id/revise` does not refresh `processing_started_at`, so the reaper judges a revision by an older timestamp. The chat route reads a cost estimate from `cache_kv`, but nothing in this code writes it, so the effective cap is the one in `ai_usage_daily`.

Tests are two Playwright specs; there are no unit or integration tests.

## Next milestones

| Milestone | User value | Done when |
|---|---|---|
| Redact the error log | Sessions and stories are not copied into logs | No `authorization` header or body text in `error_logs` |
| Full schema in migrations, with RLS | Environment can be rebuilt and audited | A clean database works from the migrations |
| Mandatory webhook signature | Fewer forged calls | Requests without a valid signature get 401 |
| Durable generation queue | A paid song survives a restart | Jobs resume after the process restarts |
| Split `server.ts` and add tests | Safer changes to payment and credits | Payment and credit rules covered by tests in CI |
