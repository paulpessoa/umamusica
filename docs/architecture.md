**English** | [Português](architecture.pt-BR.md)

# Architecture — 1Música

This document describes how 1Música is built, based on the code in this repository (`server.ts`, `src/`, `supabase/migrations/`, deploy configs). For the prioritized technical backlog see [`PLANO-MELHORIAS.md`](PLANO-MELHORIAS.md); for the referral economics see [`MODELO-UM-AMIGO-UMA-MUSICA.md`](MODELO-UM-AMIGO-UMA-MUSICA.md).

## System context

```mermaid
flowchart LR
  subgraph Client["Browser (mobile-first)"]
    SPA["React 19 SPA"]
    LS[("localStorage: session and cookie consent")]
    SPA --- LS
  end

  subgraph Hosting["Hosting"]
    VE["Vercel: static frontend"]
    RE["Render free tier: Express API"]
  end

  subgraph Backend["server.ts"]
    ROUTES["REST routes /api/*"]
    JOBS["Background jobs: reaper, cleanup, failure monitor, reconcile"]
    AIX["AI dispatcher: Groq first, Gemini fallback"]
  end

  subgraph Supabase["Supabase"]
    PG[("Postgres: users, orders, chat_sessions, otp_codes, cost_logs ...")]
    STO[("Storage bucket: songs")]
  end

  subgraph External["External services"]
    GROQ["Groq: Llama 3.1 8B + Whisper"]
    GEM["Google Gemini 2.0 Flash Lite"]
    LYR["Google Lyria 3 Pro preview"]
    MP["Mercado Pago Pix API"]
    BRV["Brevo transactional e-mail"]
  end

  GHA["GitHub Actions: CI gate, smoke test, keep-alive"]

  SPA -->|"HTTPS + Bearer session_token"| ROUTES
  VE -. "serves" .-> SPA
  RE -. "runs" .-> Backend
  ROUTES --> AIX
  AIX --> GROQ
  AIX --> GEM
  ROUTES --> LYR
  ROUTES --> PG
  ROUTES --> STO
  JOBS --> PG
  ROUTES --> MP
  MP -->|"webhook"| ROUTES
  ROUTES --> BRV
  JOBS --> BRV
  GHA -->|"GET /api/health every 10 min"| ROUTES
```

| Piece | Where | Responsibility |
|---|---|---|
| SPA | `src/` | Routes (`App.tsx`), chat, checkout, player, account pages, admin dashboard |
| API client | `src/lib/api.ts` | `apiFetch` reads the token from `localStorage`, waits for the API to wake up (`waitForBackend`) |
| Auth state | `src/contexts/AuthContext.tsx` | Persists the user in `localStorage`, re-syncs with `/api/users/me` on private routes, logs out on 401/403 |
| Player | `src/contexts/PlayerContext.tsx`, `MiniPlayer.tsx` | Single global `<audio>` element shared across pages |
| API | `server.ts` | All routes, AI calls, payments, e-mails, cost logging and background jobs in one Express app |
| Data | Supabase Postgres + Storage | Accessed only by the API with the service-role key; audio streamed through `/api/orders/:id/download` |

## Main user flows

### 1. Onboarding (login and referral)

```mermaid
flowchart TD
  INV["Friend opens /convite/CODE"] --> MASK["GET /api/invite/:code shows masked referrer e-mail"]
  MASK --> LOGIN["/login?ref=CODE"]
  HOME["Home page"] -->|"Create my song"| LOGIN
  LOGIN --> OTP["Enter e-mail and receive a 6-digit code or magic link"]
  OTP --> VALID{"Code valid and not expired?"}
  VALID -->|"no, under 5 attempts"| OTP
  VALID -->|"yes"| NEW{"Existing user?"}
  NEW -->|"yes"| ROT["Rotate session_token and reactivate if in trash"]
  NEW -->|"no"| REF{"Valid referral code?"}
  REF -->|"yes"| BONUS["New user starts with 1 free song. Referrer gets 1 if under 5 this month"]
  REF -->|"no"| PLAIN["Create user with balance 0"]
  ROT --> MENU["/menu"]
  BONUS --> MENU
  PLAIN --> MENU
```

### 2. Create and pay for a song

```mermaid
flowchart TD
  START["/chat"] --> TALK["Interview with the AI (text, voice, quick replies)"]
  TALK --> CAP{"Daily AI cost cap reached?"}
  CAP -->|"yes"| LOCK["Inputs locked, user is told to finish"]
  CAP -->|"no"| TALK
  TALK --> FIN["Finalizar e Compor"]
  LOCK --> FIN
  FIN --> CHK["POST /api/checkout"]
  CHK --> CREDIT{"Free credit available?"}
  CREDIT -->|"yes"| PAID["Order paid"]
  CREDIT -->|"no"| PEND["Order pending_payment on /checkout/:id"]
  PEND --> OPT{"How does the user pay?"}
  OPT -->|"Pix"| PIX["Generate Pix QR, poll every 3 s until approved"]
  OPT -->|"Coupon"| CPN["POST apply-coupon"]
  OPT -->|"Free song earned later"| FREE["POST use-free-song (cancels any open Pix)"]
  PIX --> PAID
  CPN --> PAID
  FREE --> PAID
  PAID --> SONG["/musica/:id"]
```

### 3. Lyrics review, generation and delivery

```mermaid
flowchart TD
  PAID["Order paid"] --> COMP["POST compose-lyrics: LLM drafts title, style, tempo, vibe, lyrics"]
  COMP --> REV["Status lyrics_review: user reads and edits lyrics"]
  REV --> GEN["POST generate: answers 202, work continues in background"]
  GEN --> MODE{"Real payment or referral credit?"}
  MODE -->|"yes"| LYRIA["Google Lyria generates audio"]
  MODE -->|"coupon or simulated"| DEMO["Demo MP3 copied for the order"]
  LYRIA --> UP["Upload to Supabase Storage songs bucket"]
  DEMO --> UP
  UP --> DONE["Status completed and delivery e-mail sent"]
  DONE --> SHARE["Public page /musica/:id, WhatsApp share, mini player"]
  LYRIA -->|"safety filter"| SAFE["Status failed_safety: user rewrites lyrics and retries"]
  SAFE --> GEN
  LYRIA -->|"quota or unknown error"| FAIL["Status failed: Pix refunded or credit/coupon returned, e-mail sent"]
```

## Sequence diagrams

### OTP authentication (passwordless)

```mermaid
sequenceDiagram
  autonumber
  actor U as User
  participant FE as Login page
  participant API as Express API
  participant DB as Supabase
  participant BR as Brevo
  U->>FE: Types e-mail
  FE->>API: GET /api/health (waitForBackend, API may be cold)
  FE->>API: POST /api/send-otp with email
  Note over API: In-memory rateLimit, 5 requests per 10 min per IP and e-mail
  API->>API: crypto.randomInt 6-digit code, expires in 5 min
  API->>DB: Delete expired otp_codes, insert new code
  API->>BR: E-mail with code and magic link /login?email=...&token=...
  API-->>FE: 200 success
  U->>FE: Types the code or opens the magic link
  FE->>API: POST /api/verify-otp with email, code, referralCode
  API->>DB: Latest non-expired otp_codes row for the e-mail
  alt 5 or more failed attempts
    API->>DB: Delete the code
    API-->>FE: 400 too many attempts
  else Wrong code
    API->>DB: attempts + 1
    API-->>FE: 400 invalid code
  else Correct code
    API->>DB: Delete the code
    API->>API: session_token = crypto.randomUUID()
    alt Existing user
      API->>DB: Save session_token, reactivate if status is trash
    else New user
      opt Valid referral code
        API->>DB: Count referrals of the referrer this month
        API->>DB: rpc increment_free_songs for the referrer if under 5
        API->>BR: Tell the referrer they earned a song
      end
      API->>DB: Insert user with unique referral_code and initial balance
    end
    API-->>FE: 200 with user and session_token
    FE->>FE: Store user in localStorage and go to /menu
  end
```

Every authenticated request then sends `Authorization: Bearer <session_token>`; `authenticate()` in `server.ts` looks the token up in `users` and requires `status = active`. `/api/logout` sets the token to `null`.

### Pix payment (Mercado Pago)

```mermaid
sequenceDiagram
  autonumber
  actor U as User
  participant FE as Checkout page
  participant API as Express API
  participant DB as Supabase
  participant MP as Mercado Pago
  FE->>API: POST /api/checkout with email and sessionId
  API->>DB: Load transcript from chat_sessions
  API->>DB: rpc consume_free_song(user_id)
  alt User has free credit
    API->>DB: Insert order as paid, payment_id bonus_balance_...
    API-->>FE: orderId and status paid
  else No credit
    API->>DB: Insert order as pending_payment, payment_id pending_mp_...
    API-->>FE: orderId and status pending_payment
    U->>FE: Taps pay with Pix
    FE->>API: POST /api/orders/:id/generate-pix
    API->>MP: POST /v1/payments (pix, 1.00 BRL, idempotency key = order id, expires in 10 min)
    MP-->>API: payment id, QR code base64, copy-paste code
    API->>DB: Save payment_id, QR, copy-paste code, payment_expires_at
    API-->>FE: QR code, copy-paste code, expiry
    loop Every 3 s while the QR is visible
      FE->>API: GET /api/orders/:id
      API-->>FE: Current status
    end
    U->>MP: Pays in the banking app
    MP->>API: POST /api/webhook/mercadopago with x-signature
    API->>API: Validate HMAC-SHA256 of id, request-id and ts
    API-->>MP: 200 received (fast ack)
    API->>MP: GET /v1/payments/:id
    MP-->>API: status approved, amount, external_reference
    API->>DB: Update order to paid only if still pending_payment
    API->>DB: Compose lyrics draft, status lyrics_review
    FE->>API: GET /api/orders/:id
    API-->>FE: Status paid or lyrics_review
    FE->>FE: Navigate to /musica/:id
  end
  Note over API,MP: On boot and via POST /api/admin/reconcile-pending-payments, pending orders from the last 12 h are re-checked with the same settle function
```

If generation later fails for a non-safety reason, the API calls `POST /v1/payments/:id/refunds` and e-mails the user. If the user pays with a coupon or a free song after a Pix was created, the open Pix is cancelled with `PUT /v1/payments/:id`.

### AI agent conversation (chat interview)

```mermaid
sequenceDiagram
  autonumber
  actor U as User
  participant FE as ChatSection
  participant API as Express API
  participant DB as Supabase
  participant GQ as Groq
  participant GM as Gemini
  opt Voice message
    U->>FE: Records audio with MediaRecorder (webm)
    FE->>API: POST /api/speech-to-text with base64 audio
    API->>GQ: Whisper large-v3 transcription in Portuguese
    GQ-->>API: Transcript
    API->>DB: cost_logs row and rpc increment_ai_usage
    API-->>FE: Transcript, sent as a normal user message
  end
  U->>FE: Sends text or taps a quick reply
  FE->>API: POST /api/chat with messages, name, sessionId
  API->>DB: enforceAICostLimit checks session and ai_usage_daily for today
  alt Daily cap reached
    API->>DB: rpc record_rate_limit_event (admin e-mail once per day per user)
    API-->>FE: 429 RATE_LIMIT_DAILY
    FE->>FE: Lock inputs and point to Finalizar e Compor
  else Under the cap
    API->>API: Keep last 40 messages (2000 chars each) and build system prompt
    API->>GQ: Chat completion with the save_user_name tool
    alt Groq fails with a non-safety error
      API->>GM: Same request (fallback)
      GM-->>API: Reply
    else Groq answers
      GQ-->>API: Reply and optional tool call
    end
    opt Model called save_user_name
      API->>DB: Update users.name
      API->>GQ: Tool-free follow-up call for the confirmation reply
      GQ-->>API: Reply
    end
    API->>DB: cost_logs row (stage chat) and rpc increment_ai_usage
    API->>DB: Insert or update chat_sessions transcript
    API-->>FE: text, nameSaved, sessionId
    FE->>FE: Parse the OPCOES marker into quick-reply buttons
  end
```

The system prompt (in `server.ts`) asks the model to be warm, ask one question at a time, answer in Brazilian Portuguese, never mention prices, warn about offensive content, and finish with an `[OPCOES: "A" | "B"]` marker whenever it offers choices. `ChatSection.tsx` parses that marker with a tolerant regex (with or without accents/quotes).

## Order state machine

Statuses come from `MusicStatus` in `src/types.ts`, plus `deleted` (soft delete set by `DELETE /api/orders/:id`). Every transition in `server.ts` is a conditional update (`.eq("status", ...)` / `.in("status", [...])`), so two concurrent requests cannot both win.

```mermaid
stateDiagram-v2
  [*] --> pending_payment : checkout_without_credit
  [*] --> paid : checkout_with_free_credit
  pending_payment --> paid : pix_approved_or_coupon_or_free_song
  paid --> lyrics_review : compose_lyrics
  lyrics_review --> paid : compose_error
  paid --> processing : generate
  lyrics_review --> processing : generate
  failed_safety --> processing : edit_lyrics_and_generate
  completed --> processing : revise
  processing --> completed : audio_saved
  processing --> failed_safety : safety_block
  processing --> failed : error_with_refund
  processing --> lyrics_review : reaper_retry
  processing --> failed : reaper_after_3_attempts
  completed --> deleted : user_deletes
  completed --> [*]
  failed --> [*]
```

## Data model

Only part of the schema is versioned. Tables marked **(migration)** come from `supabase/migrations/`; the others are **inferred** from the queries in `server.ts` and may have more columns in the real database.

```mermaid
erDiagram
  USERS ||--o{ ORDERS : places
  USERS ||--o{ CHAT_SESSIONS : owns
  USERS ||--o{ USERS : refers
  USERS ||..o{ OTP_CODES : "by email"
  USERS ||..o{ AI_USAGE_DAILY : "by email"
  USERS ||..o{ RATE_LIMIT_EVENTS : "by email"
  ORDERS ||..o{ COST_LOGS : "order_id"
  ORDERS ||..o{ FEEDBACK : "related_order_id"
  COUPONS ||..o{ ORDERS : "code in payment_id"

  USERS {
    uuid id PK
    text email
    text name
    text session_token
    text referral_code
    uuid referred_by FK
    int free_songs_balance
    text status
    timestamptz deleted_at
    timestamptz created_at
  }
  ORDERS {
    uuid id PK
    uuid user_id FK
    text email
    jsonb chat_transcript
    jsonb structured_prompt
    jsonb song_metadata
    text payment_id
    text payment_qr
    text payment_copia_e_cola
    timestamptz payment_expires_at
    text status
    text audio_storage_path
    timestamptz processing_started_at
    int attempts
    timestamptz created_at
    timestamptz updated_at
  }
  CHAT_SESSIONS {
    uuid id PK
    uuid user_id FK
    jsonb transcript
    timestamptz created_at
    timestamptz updated_at
  }
  OTP_CODES {
    uuid id PK
    text email
    text code
    timestamptz expires_at
    int attempts
    timestamptz created_at
  }
  COUPONS {
    text code PK
    int max_uses
    int current_uses
    timestamptz expires_at
  }
  FEEDBACK {
    text user_email
    text category
    uuid related_order_id
    text reason_category
    text reason_details
  }
  COST_LOGS {
    uuid order_id
    text email
    text stage
    text provider
    text model
    int input_tokens
    int output_tokens
    numeric api_cost
    text entry_mode
    timestamptz created_at
  }
  AI_USAGE_DAILY {
    text email PK
    date usage_date PK
    numeric cost_brl
    int requests
    timestamptz updated_at
  }
  RATE_LIMIT_EVENTS {
    uuid id PK
    text email
    date usage_date
    text endpoint
    numeric cost_brl
    numeric limit_brl
    boolean admin_notified
  }
  ERROR_LOGS {
    uuid id PK
    text endpoint
    text user_email
    jsonb request_data
    text error_message
    text stack_trace
  }
```

| Table | Source |
|---|---|
| `ai_usage_daily`, `rate_limit_events` (+ RLS enabled) | migration `20260717_ai_rate_limit.sql`, `20260720123258_enable_rls_ai_usage.sql` |
| `chat_sessions` | migration `20260926_add_chat_sessions.sql` |
| `orders.processing_started_at`, `orders.attempts`, `orders.payment_expires_at`, `otp_codes.attempts` | migrations `20260926_*` |
| `users`, `orders` (base), `otp_codes` (base), `coupons`, `feedback`, `cost_logs`, `error_logs`, `cache_kv` | inferred from `server.ts` |

Postgres functions (RPCs): `consume_free_song`, `increment_free_songs`, `increment_coupon_uses`, `decrement_coupon_uses`, `increment_ai_usage`, `record_rate_limit_event`. Supabase Storage: private bucket `songs`, one `<order_id>.mp3` per order.

## Background jobs (in-process)

| Job | Interval | What it does |
|---|---|---|
| `performProcessingReaper` | 5 min | Orders in `processing` for over 10 min go back to `lyrics_review` (up to 3 attempts), then `failed` with credit/coupon returned and an admin e-mail |
| `performHardDeleteCleanup` | 24 h | Hard-deletes users in `trash` for over 30 days, their orders, OTPs and audio files |
| `checkDailyFailureRate` | 30 min | E-mails the admin (max once a day) if failed orders in the last 24 h exceed `FAILURE_RATE_ALERT_THRESHOLD` (min sample of 5) |
| `reconcilePendingPayments` | On boot + admin endpoint | Re-checks `pending_payment` orders with a real Mercado Pago id from the last 12 h |

## Key technical decisions & trade-offs

- **Single `server.ts` Express app.** Everything (routes, AI, payments, jobs) lives in one ~3,900-line file, bundled by esbuild into `dist/server.cjs`. Simple to deploy on a free tier; the cost is that unit testing and code review are hard. Splitting into `routes/` and `services/` is an open item in `PLANO-MELHORIAS.md`.
- **Custom auth instead of Supabase Auth.** A `users` table with a rotating `session_token` (UUID) gives full control over OTP, referral data and soft delete. Trade-off: no token expiry by time, the token lives in `localStorage` (readable by any XSS), and sessions are single-device because each login rotates the token.
- **Provider fallback for the LLM.** `generateContentWithFallback()` tries Groq first (`PREFER_GROQ = true`, because Gemini credits ran out) and falls back to Gemini, except for safety blocks, which are re-thrown. It returns which provider/model actually ran so `logCost` records the truth. The two providers have different tool-calling formats, so the chat route keeps two tool definitions.
- **Cost as a first-class metric.** Every AI call writes to `cost_logs`; a per-user daily cap in BRL (`ai_usage_daily` + atomic RPC) is enforced before chat and voice calls. Trade-off: the cap is checked before the call, so a single turn can still overshoot; there is also a second inline check in `/api/chat` reading a `cache_kv` table that nothing in this repo writes to.
- **Lyrics review before audio.** Audio generation is the expensive step (Lyria ≈ R$ 0.20 per song according to `AGENTS.md`), so the API first drafts lyrics (`lyrics_review`) and lets the user edit them. A stable `seed` and `style_tags` are stored so a re-generation keeps the same musical identity.
- **Async generation with a reaper instead of a queue.** `/generate` answers `202` and continues in `setImmediate`; the frontend polls. There is no persistent queue, so a restart mid-generation is recovered by the reaper (timeout + attempts columns). Simple, but work is lost on restart and retries are coarse.
- **Webhook + reconciliation for payments.** The webhook acknowledges fast and settles asynchronously; the payment is always re-read from Mercado Pago (source of truth), and the order update is conditional on `pending_payment`, which makes it idempotent. A reconciliation sweep covers webhooks lost while the free-tier API was asleep. Signature validation is skipped if the secret or headers are missing, which the re-fetch partially mitigates.
- **Never expose storage.** Audio is downloaded server-side with the service-role key and streamed to the browser with HTTP range support. Completed songs are intentionally public (shareable links) while sensitive order fields are stripped.
- **Free-tier friendly operations.** The frontend pings `/api/health` from an inline script in `index.html` before React loads, `apiFetch` waits for the API, buttons show "Afinando os instrumentos..." while it wakes, and a GitHub Actions cron keeps it warm. Render only rebuilds when backend files change (`buildFilter` in `render.yaml`) and only after CI passes.
- **Demo audio for non-paying orders.** Coupons and simulated payments get a bundled demo MP3 instead of a Lyria call, protecting cost. The lookup paths are `assets/examples`, `dist/assets/examples` and `src/assets/examples`, while the files live in `public/assets/examples`; this works when the full `npm run build` copies them to `dist/`, but not when only `build:server` runs.
