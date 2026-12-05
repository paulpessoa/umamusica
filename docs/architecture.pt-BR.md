[English](architecture.md) | **Português**

# Arquitetura — 1Música

Este documento descreve como o 1Música é construído, com base no código deste repositório (`server.ts`, `src/`, `supabase/migrations/`, configs de deploy). Para o backlog técnico priorizado veja [`PLANO-MELHORIAS.md`](PLANO-MELHORIAS.md); para a economia da indicação veja [`MODELO-UM-AMIGO-UMA-MUSICA.md`](MODELO-UM-AMIGO-UMA-MUSICA.md).

## Contexto do sistema

```mermaid
flowchart LR
  subgraph Client["Navegador (mobile-first)"]
    SPA["SPA React 19"]
    LS[("localStorage: sessão e consentimento de cookies")]
    SPA --- LS
  end

  subgraph Hosting["Hospedagem"]
    VE["Vercel: frontend estático"]
    RE["Render free: API Express"]
  end

  subgraph Backend["server.ts"]
    ROUTES["Rotas REST /api/*"]
    JOBS["Jobs em background: reaper, limpeza, monitor de falhas, reconciliação"]
    AIX["Despachante de IA: Groq primeiro, fallback Gemini"]
  end

  subgraph Supabase["Supabase"]
    PG[("Postgres: users, orders, chat_sessions, otp_codes, cost_logs ...")]
    STO[("Bucket do Storage: songs")]
  end

  subgraph External["Serviços externos"]
    GROQ["Groq: Llama 3.1 8B + Whisper"]
    GEM["Google Gemini 2.0 Flash Lite"]
    LYR["Google Lyria 3 Pro preview"]
    MP["API Pix do Mercado Pago"]
    BRV["E-mail transacional Brevo"]
  end

  GHA["GitHub Actions: gate de CI, smoke test, keep-alive"]

  SPA -->|"HTTPS + Bearer session_token"| ROUTES
  VE -. "serve" .-> SPA
  RE -. "executa" .-> Backend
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
  GHA -->|"GET /api/health a cada 10 min"| ROUTES
```

| Peça | Onde | Responsabilidade |
|---|---|---|
| SPA | `src/` | Rotas (`App.tsx`), chat, checkout, player, páginas de conta, painel admin |
| Cliente de API | `src/lib/api.ts` | `apiFetch` lê o token do `localStorage` e espera a API acordar (`waitForBackend`) |
| Estado de auth | `src/contexts/AuthContext.tsx` | Persiste o usuário no `localStorage`, ressincroniza com `/api/users/me` em rotas privadas, faz logout em 401/403 |
| Player | `src/contexts/PlayerContext.tsx`, `MiniPlayer.tsx` | Um único `<audio>` global compartilhado entre as páginas |
| API | `server.ts` | Todas as rotas, chamadas de IA, pagamentos, e-mails, log de custo e jobs em background num único app Express |
| Dados | Supabase Postgres + Storage | Acessados só pela API com a service role; o áudio passa por `/api/orders/:id/download` |

## Principais fluxos de usuário

### 1. Entrada (login e indicação)

```mermaid
flowchart TD
  INV["Amigo abre /convite/CODIGO"] --> MASK["GET /api/invite/:code mostra o e-mail mascarado de quem indicou"]
  MASK --> LOGIN["/login?ref=CODIGO"]
  HOME["Página inicial"] -->|"Criar minha música"| LOGIN
  LOGIN --> OTP["Informa o e-mail e recebe código de 6 dígitos ou magic link"]
  OTP --> VALID{"Código válido e não expirado?"}
  VALID -->|"não, menos de 5 tentativas"| OTP
  VALID -->|"sim"| NEW{"Usuário já existe?"}
  NEW -->|"sim"| ROT["Gira o session_token e reativa se estiver na lixeira"]
  NEW -->|"não"| REF{"Código de indicação válido?"}
  REF -->|"sim"| BONUS["Novo usuário começa com 1 música grátis. Quem indicou ganha 1 se tiver menos de 5 no mês"]
  REF -->|"não"| PLAIN["Cria usuário com saldo 0"]
  ROT --> MENU["/menu"]
  BONUS --> MENU
  PLAIN --> MENU
```

### 2. Criar e pagar uma música

```mermaid
flowchart TD
  START["/chat"] --> TALK["Entrevista com a IA (texto, voz, respostas rápidas)"]
  TALK --> CAP{"Teto diário de custo de IA atingido?"}
  CAP -->|"sim"| LOCK["Inputs bloqueados, usuário é orientado a finalizar"]
  CAP -->|"não"| TALK
  TALK --> FIN["Finalizar e Compor"]
  LOCK --> FIN
  FIN --> CHK["POST /api/checkout"]
  CHK --> CREDIT{"Tem crédito grátis?"}
  CREDIT -->|"sim"| PAID["Pedido paid"]
  CREDIT -->|"não"| PEND["Pedido pending_payment em /checkout/:id"]
  PEND --> OPT{"Como o usuário paga?"}
  OPT -->|"Pix"| PIX["Gera QR Pix e faz polling a cada 3 s até aprovar"]
  OPT -->|"Cupom"| CPN["POST apply-coupon"]
  OPT -->|"Música grátis ganha depois"| FREE["POST use-free-song (cancela o Pix aberto)"]
  PIX --> PAID
  CPN --> PAID
  FREE --> PAID
  PAID --> SONG["/musica/:id"]
```

### 3. Revisão da letra, geração e entrega

```mermaid
flowchart TD
  PAID["Pedido paid"] --> COMP["POST compose-lyrics: LLM gera título, estilo, andamento, clima e letra"]
  COMP --> REV["Status lyrics_review: usuário lê e edita a letra"]
  REV --> GEN["POST generate: responde 202 e segue em background"]
  GEN --> MODE{"Pagamento real ou crédito de indicação?"}
  MODE -->|"sim"| LYRIA["Google Lyria gera o áudio"]
  MODE -->|"cupom ou simulado"| DEMO["MP3 de demonstração copiado para o pedido"]
  LYRIA --> UP["Upload no bucket songs do Supabase Storage"]
  DEMO --> UP
  UP --> DONE["Status completed e e-mail de entrega enviado"]
  DONE --> SHARE["Página pública /musica/:id, compartilhar no WhatsApp, mini player"]
  LYRIA -->|"filtro de segurança"| SAFE["Status failed_safety: usuário reescreve a letra e tenta de novo"]
  SAFE --> GEN
  LYRIA -->|"cota ou erro desconhecido"| FAIL["Status failed: Pix estornado ou crédito/cupom devolvido, e-mail enviado"]
```

## Diagramas de sequência

### Autenticação por OTP (sem senha)

```mermaid
sequenceDiagram
  autonumber
  actor U as Usuário
  participant FE as Página de login
  participant API as API Express
  participant DB as Supabase
  participant BR as Brevo
  U->>FE: Digita o e-mail
  FE->>API: GET /api/health (waitForBackend, a API pode estar fria)
  FE->>API: POST /api/send-otp com o e-mail
  Note over API: rateLimit em memória, 5 requisições a cada 10 min por IP e e-mail
  API->>API: crypto.randomInt gera código de 6 dígitos, expira em 5 min
  API->>DB: Apaga otp_codes expirados e insere o novo código
  API->>BR: E-mail com o código e o magic link /login?email=...&token=...
  API-->>FE: 200 success
  U->>FE: Digita o código ou abre o magic link
  FE->>API: POST /api/verify-otp com email, code, referralCode
  API->>DB: Último otp_codes não expirado do e-mail
  alt 5 ou mais tentativas erradas
    API->>DB: Apaga o código
    API-->>FE: 400 muitas tentativas
  else Código errado
    API->>DB: attempts + 1
    API-->>FE: 400 código inválido
  else Código certo
    API->>DB: Apaga o código
    API->>API: session_token = crypto.randomUUID()
    alt Usuário existente
      API->>DB: Salva session_token e reativa se status for trash
    else Usuário novo
      opt Código de indicação válido
        API->>DB: Conta indicações de quem indicou no mês
        API->>DB: rpc increment_free_songs para quem indicou se tiver menos de 5
        API->>BR: Avisa quem indicou que ganhou uma música
      end
      API->>DB: Insere usuário com referral_code único e saldo inicial
    end
    API-->>FE: 200 com o usuário e session_token
    FE->>FE: Salva o usuário no localStorage e vai para /menu
  end
```

Toda requisição autenticada envia `Authorization: Bearer <session_token>`; `authenticate()` no `server.ts` procura o token em `users` e exige `status = active`. O `/api/logout` zera o token.

### Pagamento Pix (Mercado Pago)

```mermaid
sequenceDiagram
  autonumber
  actor U as Usuário
  participant FE as Página de checkout
  participant API as API Express
  participant DB as Supabase
  participant MP as Mercado Pago
  FE->>API: POST /api/checkout com email e sessionId
  API->>DB: Carrega o transcript de chat_sessions
  API->>DB: rpc consume_free_song(user_id)
  alt Usuário tem crédito grátis
    API->>DB: Insere pedido como paid, payment_id bonus_balance_...
    API-->>FE: orderId e status paid
  else Sem crédito
    API->>DB: Insere pedido como pending_payment, payment_id pending_mp_...
    API-->>FE: orderId e status pending_payment
    U->>FE: Toca em pagar com Pix
    FE->>API: POST /api/orders/:id/generate-pix
    API->>MP: POST /v1/payments (pix, 1,00 BRL, chave de idempotência = id do pedido, expira em 10 min)
    MP-->>API: id do pagamento, QR code base64, copia-e-cola
    API->>DB: Salva payment_id, QR, copia-e-cola, payment_expires_at
    API-->>FE: QR code, copia-e-cola, validade
    loop A cada 3 s enquanto o QR está na tela
      FE->>API: GET /api/orders/:id
      API-->>FE: Status atual
    end
    U->>MP: Paga no app do banco
    MP->>API: POST /api/webhook/mercadopago com x-signature
    API->>API: Valida HMAC-SHA256 de id, request-id e ts
    API-->>MP: 200 received (ack rápido)
    API->>MP: GET /v1/payments/:id
    MP-->>API: status approved, valor, external_reference
    API->>DB: Atualiza pedido para paid só se ainda estiver pending_payment
    API->>DB: Compõe o rascunho da letra, status lyrics_review
    FE->>API: GET /api/orders/:id
    API-->>FE: Status paid ou lyrics_review
    FE->>FE: Navega para /musica/:id
  end
  Note over API,MP: No boot e via POST /api/admin/reconcile-pending-payments, pedidos pendentes das últimas 12 h são reconferidos com a mesma função de liquidação
```

Se a geração falhar depois por um motivo que não seja o filtro de segurança, a API chama `POST /v1/payments/:id/refunds` e avisa o usuário por e-mail. Se o usuário pagar com cupom ou música grátis depois de um Pix já criado, o Pix aberto é cancelado com `PUT /v1/payments/:id`.

### Conversa com o agente de IA (entrevista no chat)

```mermaid
sequenceDiagram
  autonumber
  actor U as Usuário
  participant FE as ChatSection
  participant API as API Express
  participant DB as Supabase
  participant GQ as Groq
  participant GM as Gemini
  opt Mensagem de voz
    U->>FE: Grava áudio com MediaRecorder (webm)
    FE->>API: POST /api/speech-to-text com o áudio em base64
    API->>GQ: Transcrição Whisper large-v3 em português
    GQ-->>API: Texto transcrito
    API->>DB: Linha em cost_logs e rpc increment_ai_usage
    API-->>FE: Texto, enviado como mensagem normal do usuário
  end
  U->>FE: Envia texto ou toca numa resposta rápida
  FE->>API: POST /api/chat com messages, name, sessionId
  API->>DB: enforceAICostLimit confere a sessão e ai_usage_daily de hoje
  alt Teto diário atingido
    API->>DB: rpc record_rate_limit_event (e-mail ao admin 1 vez por dia por usuário)
    API-->>FE: 429 RATE_LIMIT_DAILY
    FE->>FE: Bloqueia inputs e indica Finalizar e Compor
  else Abaixo do teto
    API->>API: Mantém as últimas 40 mensagens (2000 caracteres cada) e monta o system prompt
    API->>GQ: Chat completion com a ferramenta save_user_name
    alt Groq falha com erro que não é de segurança
      API->>GM: Mesma requisição (fallback)
      GM-->>API: Resposta
    else Groq responde
      GQ-->>API: Resposta e tool call opcional
    end
    opt Modelo chamou save_user_name
      API->>DB: Atualiza users.name
      API->>GQ: Segunda chamada sem ferramentas para a resposta de confirmação
      GQ-->>API: Resposta
    end
    API->>DB: Linha em cost_logs (stage chat) e rpc increment_ai_usage
    API->>DB: Insere ou atualiza o transcript em chat_sessions
    API-->>FE: text, nameSaved, sessionId
    FE->>FE: Converte o marcador OPCOES em botões de resposta rápida
  end
```

O system prompt (no `server.ts`) pede que o modelo seja caloroso, faça uma pergunta por vez, responda em português do Brasil, nunca fale de preço, avise sobre conteúdo ofensivo e termine com um marcador `[OPCOES: "A" | "B"]` sempre que oferecer escolhas. O `ChatSection.tsx` interpreta esse marcador com uma regex tolerante (com ou sem acento/aspas).

## Máquina de estados do pedido

Os status vêm de `MusicStatus` em `src/types.ts`, mais `deleted` (soft delete feito por `DELETE /api/orders/:id`). Toda transição no `server.ts` é um update condicional (`.eq("status", ...)` / `.in("status", [...])`), então duas requisições simultâneas não conseguem vencer ao mesmo tempo.

```mermaid
stateDiagram-v2
  [*] --> pending_payment : checkout_sem_credito
  [*] --> paid : checkout_com_credito_gratis
  pending_payment --> paid : pix_aprovado_ou_cupom_ou_musica_gratis
  paid --> lyrics_review : compor_letra
  lyrics_review --> paid : erro_na_composicao
  paid --> processing : gerar
  lyrics_review --> processing : gerar
  failed_safety --> processing : editar_letra_e_gerar
  completed --> processing : revisar
  processing --> completed : audio_salvo
  processing --> failed_safety : bloqueio_de_seguranca
  processing --> failed : erro_com_estorno
  processing --> lyrics_review : reaper_nova_tentativa
  processing --> failed : reaper_apos_3_tentativas
  completed --> deleted : usuario_exclui
  completed --> [*]
  failed --> [*]
```

## Modelo de dados

Só parte do schema está versionada. Tabelas marcadas como **(migration)** vêm de `supabase/migrations/`; as outras foram **inferidas** das queries do `server.ts` e podem ter mais colunas no banco real.

```mermaid
erDiagram
  USERS ||--o{ ORDERS : faz
  USERS ||--o{ CHAT_SESSIONS : possui
  USERS ||--o{ USERS : indica
  USERS ||..o{ OTP_CODES : "por email"
  USERS ||..o{ AI_USAGE_DAILY : "por email"
  USERS ||..o{ RATE_LIMIT_EVENTS : "por email"
  ORDERS ||..o{ COST_LOGS : "order_id"
  ORDERS ||..o{ FEEDBACK : "related_order_id"
  COUPONS ||..o{ ORDERS : "codigo no payment_id"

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

| Tabela | Origem |
|---|---|
| `ai_usage_daily`, `rate_limit_events` (+ RLS habilitado) | migrations `20260717_ai_rate_limit.sql`, `20260720123258_enable_rls_ai_usage.sql` |
| `chat_sessions` | migration `20260926_add_chat_sessions.sql` |
| `orders.processing_started_at`, `orders.attempts`, `orders.payment_expires_at`, `otp_codes.attempts` | migrations `20260926_*` |
| `users`, `orders` (base), `otp_codes` (base), `coupons`, `feedback`, `cost_logs`, `error_logs`, `cache_kv` | inferidas do `server.ts` |

Funções Postgres (RPCs): `consume_free_song`, `increment_free_songs`, `increment_coupon_uses`, `decrement_coupon_uses`, `increment_ai_usage`, `record_rate_limit_event`. Supabase Storage: bucket privado `songs`, um `<order_id>.mp3` por pedido.

## Jobs em background (no mesmo processo)

| Job | Intervalo | O que faz |
|---|---|---|
| `performProcessingReaper` | 5 min | Pedidos em `processing` há mais de 10 min voltam para `lyrics_review` (até 3 tentativas) e depois viram `failed`, com crédito/cupom devolvido e e-mail ao admin |
| `performHardDeleteCleanup` | 24 h | Exclui de vez usuários na lixeira há mais de 30 dias, com pedidos, OTPs e arquivos de áudio |
| `checkDailyFailureRate` | 30 min | Manda e-mail ao admin (no máximo 1 por dia) se os pedidos com falha nas últimas 24 h passarem de `FAILURE_RATE_ALERT_THRESHOLD` (amostra mínima de 5) |
| `reconcilePendingPayments` | No boot + endpoint admin | Reconfere pedidos `pending_payment` com id real do Mercado Pago das últimas 12 h |

## Principais decisões técnicas e trade-offs

- **Um único `server.ts` com Express.** Tudo (rotas, IA, pagamentos, jobs) vive num arquivo de ~3.900 linhas, empacotado pelo esbuild em `dist/server.cjs`. Simples de publicar num plano gratuito; o custo é que teste unitário e code review ficam difíceis. Fatiar em `routes/` e `services/` é item aberto no `PLANO-MELHORIAS.md`.
- **Auth própria em vez do Supabase Auth.** Uma tabela `users` com `session_token` (UUID) rotativo dá controle total sobre OTP, dados de indicação e soft delete. Trade-off: o token não expira por tempo, fica no `localStorage` (legível por qualquer XSS) e a sessão é de um dispositivo só, porque cada login gira o token.
- **Fallback de provedor de LLM.** `generateContentWithFallback()` tenta o Groq primeiro (`PREFER_GROQ = true`, porque os créditos do Gemini acabaram) e cai para o Gemini, exceto em bloqueio de segurança, que é repassado. A função devolve qual provedor/modelo rodou de fato, para o `logCost` registrar a verdade. Os dois provedores têm formatos diferentes de tool calling, então a rota de chat mantém duas definições da ferramenta.
- **Custo como métrica de primeira classe.** Toda chamada de IA grava em `cost_logs`; um teto diário por usuário em reais (`ai_usage_daily` + RPC atômica) é aplicado antes das chamadas de chat e voz. Trade-off: o teto é checado antes da chamada, então um turno ainda pode estourar; existe também uma segunda checagem dentro do `/api/chat` que lê uma tabela `cache_kv` que nada neste repositório escreve.
- **Revisão da letra antes do áudio.** Gerar áudio é a etapa cara (Lyria ≈ R$ 0,20 por música segundo o `AGENTS.md`), então a API primeiro rascunha a letra (`lyrics_review`) e deixa o usuário editar. Um `seed` e `style_tags` estáveis são guardados para uma nova geração manter a mesma identidade musical.
- **Geração assíncrona com reaper em vez de fila.** O `/generate` responde `202` e continua em `setImmediate`; o frontend faz polling. Não há fila persistente, então um restart no meio da geração é recuperado pelo reaper (timeout + coluna de tentativas). Simples, mas o trabalho em andamento se perde no restart e as novas tentativas são grosseiras.
- **Webhook + reconciliação nos pagamentos.** O webhook responde rápido e liquida de forma assíncrona; o pagamento é sempre relido no Mercado Pago (fonte da verdade) e o update do pedido é condicional a `pending_payment`, o que o torna idempotente. Uma varredura de reconciliação cobre webhooks perdidos enquanto a API free dormia. A validação de assinatura é pulada se faltar o segredo ou os headers, o que a releitura mitiga em parte.
- **Nunca expor o storage.** O áudio é baixado no servidor com a service role e transmitido ao navegador com suporte a HTTP range. Músicas prontas são públicas de propósito (links compartilháveis), mas os campos sensíveis do pedido são removidos.
- **Operação amigável ao plano gratuito.** O frontend faz ping em `/api/health` por um script inline no `index.html` antes do React carregar, o `apiFetch` espera a API, os botões mostram "Afinando os instrumentos..." enquanto ela acorda, e um cron do GitHub Actions a mantém aquecida. O Render só rebuilda quando arquivos do backend mudam (`buildFilter` no `render.yaml`) e só depois da CI passar.
- **Áudio de demonstração para pedidos sem pagamento.** Cupons e pagamentos simulados recebem um MP3 de demonstração em vez de chamar a Lyria, protegendo o custo. Os caminhos procurados são `assets/examples`, `dist/assets/examples` e `src/assets/examples`, mas os arquivos estão em `public/assets/examples`; funciona quando o `npm run build` completo os copia para `dist/`, mas não quando só o `build:server` roda.
