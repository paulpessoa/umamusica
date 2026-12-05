[English](README.md) | **Português**

# 🎵 1Música — suas palavras viram música

App web mobile-first em que um entrevistador de IA coleta uma história real, escreve a letra e produz uma música personalizada por **R$ 1,00 via Pix** (ou de graça, por indicação).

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
    <img src="assets/demo-umamusica.gif" alt="Demonstração do 1Música" width="1280" height="607">
  </a>
  <p><em>Clique na imagem para abrir a aplicação</em></p>
</div>

## Demo

| O quê | Onde |
|---|---|
| App web (Vercel) | [umamusica.vercel.app](https://umamusica.vercel.app) |
| API | Deploy no Render a partir do [`render.yaml`](render.yaml) (também existem `Dockerfile`, `railway.toml` e `nixpacks.toml`) |
| Endpoints antigos do README anterior | API no Cloud Run: [umamusica-369350924489.us-east1.run.app](https://umamusica-369350924489.us-east1.run.app) · Preview do AI Studio: [ais-dev-…run.app](https://ais-dev-nnhg6xmwqtqe6av4j4tmgt-511413117051.us-east1.run.app/) |

## Sobre / Problema

Uma música personalizada é um presente marcante, mas contratar um compositor é caro e demorado, e as ferramentas genéricas de música com IA esperam que você saiba escrever um bom prompt. O 1Música inverte isso: um chat amigável (texto ou voz) faz as perguntas certas — para quem é a música, apelidos, piadas internas, memórias marcantes — e transforma as respostas em letra e áudio. O preço é propositalmente simbólico (R$ 1,00), e o modelo de crescimento atual é "um amigo, uma música": convide um amigo e os dois ganham uma música grátis (veja [`docs/MODELO-UM-AMIGO-UMA-MUSICA.md`](docs/MODELO-UM-AMIGO-UMA-MUSICA.md)).

## Funcionalidades

- **Login sem senha** — OTP de 6 dígitos por e-mail e magic link de um clique, validade de 5 minutos, no máximo 5 tentativas por código, rate limit em memória no `/api/send-otp`.
- **Chat de entrevista com IA** — Groq (`llama-3.1-8b-instant`) como modelo principal e Gemini (`gemini-2.0-flash-lite`) como fallback automático. O modelo gera botões de resposta rápida com o marcador `[OPCOES: ...]` e chama a ferramenta `save_user_name` (function calling) para lembrar como o usuário quer ser chamado. As conversas ficam salvas no servidor em `chat_sessions`.
- **Mensagens de voz** — gravação estilo WhatsApp (`MediaRecorder`) transcrita em português com o Groq Whisper `whisper-large-v3`.
- **Checkout Pix** — o crédito grátis é consumido de forma atômica primeiro; se não houver, o pedido fica em `pending_payment` e o QR Code / copia-e-cola é gerado sob demanda pela API do Mercado Pago (R$ 1,00, expira em 10 minutos, chave de idempotência). Também aceita cupom e "usar minha música grátis".
- **Confirmação de pagamento confiável** — webhook do Mercado Pago com validação de assinatura HMAC, pagamento consultado de novo no Mercado Pago antes de liquidar e um job de reconciliação no boot (e endpoint de admin) para webhooks perdidos enquanto o servidor free dormia. A interface faz polling do pedido a cada 3 s.
- **Revisão da letra antes do áudio** — depois do pagamento a API gera título, estilo, andamento, clima e letra; o usuário pode editar antes da geração de áudio (paga) na Google Lyria. A geração é assíncrona (HTTP 202 + polling).
- **Tratamento de falhas** — bloqueio pelo filtro de segurança leva o pedido para `failed_safety` e o usuário pode reescrever a letra; outras falhas estornam o Pix automaticamente pela API de refunds do Mercado Pago e devolvem crédito/uso de cupom. Um reaper tenta de novo pedidos presos em `processing` e avisa o admin.
- **Entrega e compartilhamento** — e-mail com links para ouvir e baixar, página pública `/musica/:id` para músicas prontas, compartilhamento no WhatsApp, áudio transmitido pela própria API (com suporte a HTTP range) para nunca expor a URL do storage, e mini player persistente.
- **Programa de indicação** — links `/convite/:code` com e-mail do indicador mascarado; quem foi convidado e quem convidou ganham uma música cada (limite de 5 por mês para quem indica).
- **Gestão de conta** — nome de perfil, histórico de compras e de chats, exclusão de música/chat com motivo, exclusão de conta com lixeira (reativa no próximo login) e exclusão definitiva após 30 dias.
- **Controle de custo e admin** — toda chamada de IA é registrada em `cost_logs`; um teto diário de custo de IA por usuário (padrão R$ 0,05) bloqueia o chat com mensagem amigável; `/admin/custos` mostra custo x receita, custo por música e um funil (chats → checkouts → concluídos → falhas).
- **Operação no plano gratuito** — o frontend acorda a API antes da primeira requisição (`waitForBackend()`), um job do GitHub Actions faz ping em `/api/health` a cada 10 minutos, e o servidor manda e-mail ao admin em erros e quando a taxa diária de falhas sai do normal.

## Stack

| Camada | Tecnologia | Por quê |
|---|---|---|
| Frontend | React 19, TypeScript, Vite 6, React Router 7 | SPA com build rápido; em desenvolvimento roda como middleware do Vite dentro do Express |
| Estilo e animação | Tailwind CSS v4 (`@tailwindcss/vite`), `motion` (Framer Motion), `lucide-react` | Estilo utilitário sem arquivo de config, animações suaves no chat/loaders, ícones consistentes |
| Backend | Node.js 24, Express 4 (`server.ts`), empacotado com esbuild em `dist/server.cjs` | Um único arquivo pequeno para deploy no Render/containers |
| Banco e arquivos | Supabase Postgres + Storage (service role, só no servidor) | Postgres gerenciado com RPCs para atualizações atômicas de crédito/cupom e bucket privado `songs` |
| Autenticação | Tabela `users` própria + `session_token` (sem Supabase Auth) | Controle total do OTP, sessões e dados de indicação (veja [`AGENTS.md`](AGENTS.md)) |
| IA conversacional | Groq `llama-3.1-8b-instant` → fallback Gemini `gemini-2.0-flash-lite` (`@google/genai`) | Custo baixo por turno e resiliência quando um provedor fica sem cota |
| Fala para texto | Groq Whisper `whisper-large-v3` | Mensagens de voz em português |
| Geração de música | Google Lyria (`lyria-3-pro-preview`) | Áudio cantado a partir da letra + prompt de estilo |
| Pagamentos | API REST Pix do Mercado Pago | Pix é o meio de pagamento instantâneo padrão no Brasil |
| E-mail | API transacional da Brevo | E-mails de OTP, entrega, estorno e alertas via HTTPS |
| Testes | Playwright | Testes E2E/smoke com rotas da API mockadas |
| CI/CD e hospedagem | GitHub Actions, Vercel (frontend), Render Blueprint (API) | Gate de typecheck + build antes do deploy no Render; hospedagem a custo zero |

## Arquitetura

```mermaid
flowchart LR
  U["Usuário (navegador mobile)"] --> FE["SPA React na Vercel"]
  FE -->|"REST /api"| API["API Express (server.ts)"]
  API --> DB[("Supabase Postgres")]
  API --> ST[("Supabase Storage: songs")]
  API --> LLM["Groq Llama 3.1 / fallback Gemini"]
  API --> STT["Groq Whisper"]
  API --> LY["Google Lyria"]
  API --> MP["Mercado Pago Pix"]
  MP -->|"webhook"| API
  API --> BR["E-mail Brevo"]
  GH["GitHub Actions keep-alive"] -->|"GET /api/health"| API
```

Diagramas completos (componentes, fluxos de usuário, diagramas de sequência do OTP, do Pix e do agente de chat, modelo de dados e máquina de estados do pedido): [`docs/architecture.pt-BR.md`](docs/architecture.pt-BR.md).

## Como rodar

### Pré-requisitos

- Node.js 24 (veja [`.nvmrc`](.nvmrc))
- Um projeto Supabase. **Atenção:** só parte do schema está versionada em [`supabase/migrations/`](supabase/migrations) (uso de IA, sessões de chat, RPCs de crédito e algumas colunas). As tabelas base (`users`, `orders`, `otp_codes`, `coupons`, `feedback`, `cost_logs`, `error_logs`, `cache_kv`) ainda não estão no repositório — [`docs/architecture.pt-BR.md`](docs/architecture.pt-BR.md#modelo-de-dados) lista as colunas que o código espera.
- Chaves de API do Groq e/ou Gemini, Mercado Pago (opcional localmente) e Brevo (opcional localmente — em desenvolvimento o OTP aparece no console do servidor).

### Instalação

```bash
npm install
cp .env.example .env   # depois preencha os valores
```

### Variáveis de ambiente

| Nome | Usada por | Observações |
|---|---|---|
| `GEMINI_API_KEY` | API | Modelo Gemini de fallback e geração de música na Lyria |
| `GROQ_API_KEY` | API | Modelo principal do chat e Whisper. Não está no `.env.example`, está no `render.yaml` |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | API | Só no servidor, nunca exposta ao navegador |
| `ML_TOKEN` (ou `ML_TOKEN_TEST`) | API | Access token do Mercado Pago |
| `MP_WEBHOOK_SECRET` (ou `ML_WEBHOOK_SECRET`) | API | Validação de assinatura do webhook. Não está no `.env.example` |
| `BREVO_API_KEY`, `BREVO_SENDER_EMAIL` | API | E-mail transacional. `BREVO_API_KEY` não está no `.env.example` |
| `FRONTEND_URL`, `API_URL` (fallback `APP_URL`) | API | Magic links, links dos e-mails e CORS |
| `VITE_API_URL` | Build do frontend | URL base do backend; vazio = mesma origem |
| `ADMIN_EMAILS`, `ADMIN_DASHBOARD_KEY` | API | Acesso admin a `/admin/custos` e `/api/admin/*` |
| `RATE_LIMIT_ENABLED`, `DAILY_AI_COST_LIMIT_BRL`, `USD_TO_BRL`, `WHISPER_COST_PER_CALL_BRL` | API | Teto diário de custo de IA por usuário |
| `GROQ_INPUT_COST_USD`, `GROQ_OUTPUT_COST_USD`, `GEMINI_INPUT_COST_USD`, `GEMINI_OUTPUT_COST_USD`, `LYRIA_API_COST` | API | Preços usados nas estimativas de custo |
| `ALLOW_SIMULATED_PAYMENT` | API | Precisa ser exatamente `true` para habilitar `/simulate-payment` |
| `FREE_SONGS_REAL_AUDIO` | API | `false` faz as músicas de indicação usarem o MP3 de demonstração em vez da Lyria |
| `FAILURE_RATE_ALERT_THRESHOLD` | API | Proporção de pedidos com falha (24 h) que dispara e-mail ao admin |
| `PORT`, `NODE_ENV` | API | Padrões: `3000` e modo desenvolvimento com middleware do Vite |

O `.env.example` também traz `SMTP_HOST`, `SMTP_PORT`, `SMTP_API_KEY` e `ML_P_KEY`, que o `server.ts` hoje não lê.

### Rodar, buildar, testar

```bash
npm run dev       # tsx watch server.ts — API + Vite dev middleware em http://localhost:3000
npm run lint      # tsc --noEmit (checagem de tipos)
npm run build     # vite build + bundle esbuild da API (dist/server.cjs)
npm run build:server  # só o bundle da API (o que o Render builda)
npm start         # node dist/server.cjs
npm test          # playwright test
```

O Playwright sobe o `npm run dev` sozinho, a menos que `PLAYWRIGHT_BASE_URL` esteja definida. O `tests/login.spec.ts` aponta para a URL de produção por padrão e mocka as rotas da API; a CI roda esse teste como smoke test não bloqueante depois do job de typecheck/build.

## Estrutura do projeto

```text
.
├── server.ts               # API Express: auth, chat, pagamentos, geração, admin, jobs em background
├── src/
│   ├── App.tsx             # Rotas e guardas de rota
│   ├── pages/              # Home, Login, Menu, MySongs, Friends, Invite, AdminCosts, FAQ, páginas legais
│   ├── components/         # ChatSection, CheckoutSection, SuccessSection, players, modais, MobileFrame
│   ├── contexts/           # AuthContext (sessão no localStorage), PlayerContext (player global)
│   ├── lib/api.ts          # apiFetch + helpers para acordar o backend
│   ├── types.ts            # Tipos compartilhados (status do pedido, mensagem, metadados da música)
│   └── theme-colors.ts     # Paleta da marca e helpers de cor para SVG
├── supabase/migrations/    # SQL versionado (schema parcial, RPCs)
├── tests/                  # Specs do Playwright
├── public/                 # favicon, imagem OG, MP3s de demonstração
├── docs/                   # Arquitetura, design system, plano de melhorias, modelo de crescimento, kit de marketing
├── .github/workflows/      # Gate de CI + smoke test, ping keep-alive
└── render.yaml             # Blueprint do Render para a API
```

## Documentação

- [Arquitetura](docs/architecture.pt-BR.md) — componentes, fluxos, diagramas de sequência, modelo de dados, decisões
- [Design system](docs/design-system.pt-BR.md) — cores, tipografia, componentes, acessibilidade
- [Plano de melhorias](docs/PLANO-MELHORIAS.md) — backlog técnico priorizado (P0–P3) com diagnóstico e critério de aceite
- [Modelo "Um amigo, uma música"](docs/MODELO-UM-AMIGO-UMA-MUSICA.md) — economia e riscos da indicação
- [Kit de marketing](docs/marketing/README.md) — posts da campanha, artes e gerador
- [AGENTS.md](AGENTS.md) — convenções, modelo de auth e notas de deploy

## Roadmap

A partir do [`docs/PLANO-MELHORIAS.md`](docs/PLANO-MELHORIAS.md), do [`docs/MODELO-UM-AMIGO-UMA-MUSICA.md`](docs/MODELO-UM-AMIGO-UMA-MUSICA.md) e do README anterior:

- [x] Geração real de áudio (Google Lyria)
- [x] Webhook do Mercado Pago com validação de assinatura e reconciliação
- [ ] Fatiar o `server.ts` em `routes/` e `services/` para permitir testes unitários
- [ ] Passar todas as requisições pelo `apiFetch` (tratamento central de 401)
- [ ] Versionar o schema completo do banco em `supabase/migrations/`
- [ ] Validar o teto diário de R$ 0,05 contra o custo real em `/admin/custos`
- [ ] Antifraude na indicação (creditar quem indicou só depois da primeira música do amigo, ou bloquear e-mails descartáveis)
- [ ] Reprodução em segundo plano / playlists e feed público de músicas compartilhadas

## Licença

Ainda não há arquivo de licença, então por padrão o código não está licenciado para reuso.

## Autor

**Paul Pessoa** — Frontend Engineer, Brasil
[GitHub](https://github.com/paulpessoa) · [LinkedIn](https://linkedin.com/in/paulmspessoa)
