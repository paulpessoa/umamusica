# Agentes 1Música

## Convenções
- Backend em `server.ts` (Express + Vite dev middleware). Frontend em `src/`.
- Tipos compartilhados em `src/types.ts`.
- Custos de IA são registrados via `logCost()` em `server.ts`.
- Rotas de admin usam `x-admin-key` ou `session_token` de usuário admin.
- Pagamentos com Pix ficam em `payments.ts` (registro, confirmação e estorno). A tabela `payments` guarda o valor cobrado em cada Pix, e a receita de `/admin/custos` sai dela (`admin_finance`). Teste: `npm run test:server`.
- Quem abre, lê e ouve uma música pronta é decidido em `access.ts`. `orders.plan` nulo = público, como sempre foi; plano restrito = só o dono, sem letra, com link de áudio assinado e com prazo. Rota nova que devolva música usa `songView`.
- O e-mail da música pronta sai por `song-delivery.ts`: MP3 anexado até o limite, senão só o link; tenta de novo e avisa o admin. Roda depois de o pedido virar `completed` e nunca lança erro, para falha de e-mail não mexer no pedido nem estornar.

## Auth model
O projeto usa um sistema de auth customizado, **não** o `auth.users` do Supabase.

- **Tabela `users`**: armazena `email`, `session_token`, `referral_code`, `free_songs_balance`, `status`, etc.
- **Login**: email + OTP de 6 dígitos enviado por e-mail (Brevo). O OTP expira em 5 minutos.
- **Session token**: `crypto.randomUUID()` gerado a cada verify bem-sucedido. Rotacionado a cada login.
- **Logout**: `/api/logout` anula o `session_token` (`update({ session_token: null })`).
- **Por que não `auth.users`**: login por magic-link/OTP sem dependência de Supabase Auth; controle total sobre `session_token` e dados do usuário no schema custom.

## Plano de melhorias
Backlog técnico revisado e priorizado em [`docs/PLANO-MELHORIAS.md`](docs/PLANO-MELHORIAS.md)
(P0 = crítico, P3 = polimento). Consulte antes de mexer no fluxo de pagamento,
auth ou geração de áudio — o item correspondente já traz diagnóstico, arquivo/linha
e critério de aceite. Ao concluir um item, marque-o no arquivo.

## Modelo de crescimento
"Um amigo, uma música": indicação dá 1 música grátis **real** (Lyria) para quem indica e para o amigo, só quando a primeira música paga com Pix do amigo fica pronta (`reward_referral`). Vídeo de reação aprovado à mão dá 3 (`approve_video`). Cupons: regras em `claim_coupon`. Pix R$ 1,00 até 31/12/2026, R$ 9,90 depois. Detalhes, custos e riscos em [`docs/MODELO-UM-AMIGO-UMA-MUSICA.md`](docs/MODELO-UM-AMIGO-UMA-MUSICA.md). Flag: `FREE_SONGS_REAL_AUDIO`.

## Custo por música
- Alvo: Lyria ~R$ 0,20/música. Preço de venda: R$ 1,00 até 31/12/2026 às 23:59:59 (Brasília) e R$ 9,90 a partir de 01/01/2027 (`priceAt()` em `src/types.ts`).
- Instrumentação: `logCost` em `/api/chat`, `/api/speech-to-text`, `/api/orders/:id/compose-lyrics`, `/api/orders/:id/generate`.
- Dashboard: `/admin/custos` (AdminCosts.tsx) com filtros e breakdown por etapa.

## Deploy (custo zero)
- **Frontend**: Vercel (estático, não dorme). `VITE_API_URL` aponta para o backend.
- **Backend**: Render free via [`render.yaml`](render.yaml) — builda só a API (`npm run build:server`) e só redeploya quando `server.ts`/`src/types.ts`/`package*.json` mudam.
- O Render free dorme após 15 min sem tráfego. Um cron no Supabase (pg_cron + pg_net, ver [`20261222_keep_api_awake.sql`](supabase/migrations/20261222_keep_api_awake.sql)) faz ping em `/api/health` a cada 10 min, das 07h à 00h de Brasília. O cron do GitHub Actions atrasava horas e foi removido.
- No frontend, `waitForBackend()` (`src/lib/api.ts`) é aguardado por `apiFetch`; use `useBackendReady()` para mostrar estado de "acordando" em botões.
