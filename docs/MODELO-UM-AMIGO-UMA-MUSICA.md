# Modelo "Um amigo, uma música"

> **Regra atual (23/12/2026):** o prêmio (1 para cada) só sai quando a primeira música paga com Pix do amigo
> fica pronta, no máximo 3 por mês para quem indica. Nada é creditado no cadastro. Vídeo de reação aprovado vale
> 3 músicas. O texto abaixo descreve a regra antiga.

> Decisão de produto (out/2026): até o fim do ano o 1Música cresce por **indicação**,
> não por venda. Cada amigo que entra = uma música grátis. Pagar (R$ 1,00 via Pix)
> continua disponível para quem não quer esperar ou quer mais músicas.

## Como funciona

```
Você ──(link /convite/SEU_CODIGO)──► Amigo cria conta (OTP)
   │                                      │
   └─ +1 música grátis (até 3/mês)        └─ +1 música grátis na hora
```

| Quem | Ganha | Onde está no código |
|---|---|---|
| Amigo convidado | 1 música ao criar a conta | `server.ts` → `/api/verify-otp` (`initialBalance = 1`) |
| Quem convidou | 1 música por amigo, máx. 5/mês | `server.ts` → `increment_free_songs` RPC |
| Checkout | Usa saldo grátis antes de pedir Pix | `server.ts` → `/api/checkout` (`consume_free_song`) |

## O que mudou nesta rodada

1. **Música grátis agora é real.** Antes, pedidos pagos com saldo (`payment_id = bonus_balance_*`)
   recebiam o MP3 de demonstração (`assets/examples/*.mp3`) — o "prêmio" da indicação
   era uma música genérica. Agora usam a Lyria de verdade.
   - Função: `shouldUseRealLyria()` em `server.ts`.
   - Desligar (volta para o demo): `FREE_SONGS_REAL_AUDIO=FALSE` no Render.
2. **Custo do demo não é mais contabilizado.** `logCost(stage=music_generation)` só roda quando
   a Lyria é chamada de fato — o `/admin/custos` deixa de mostrar R$ 0,20 fantasma por cupom/demo.

3. **Usar a música grátis num pedido que já está aguardando Pix.** Novo endpoint
   `POST /api/orders/:id/use-free-song`: consome 1 crédito (RPC atômica `consume_free_song`),
   muda o pedido de `pending_payment` → `paid` (update condicional; se o Pix já tiver sido pago,
   devolve o crédito) e cancela o Pix do MercadoPago se já existia. Cobre o caso "criei a música,
   não quis pagar, convidei um amigo, ganhei saldo".

   ```bash
   curl -X POST "$API/api/orders/<ORDER_ID>/use-free-song" -H "Authorization: Bearer <SESSION_TOKEN>"
   # 200 {"success":true,"status":"paid","freeSongsBalance":0}
   # 400 sem saldo · 409 pedido não está em pending_payment
   ```

Cupons (`coupon_*`) e pagamentos simulados continuam no demo, de propósito.

## Custo esperado

- Lyria ≈ **R$ 0,20/música**. Cada indicação válida gera até **2 músicas** (amigo + quem indicou)
  → custo máximo ≈ **R$ 0,40 por amigo novo**.
- Teto natural por usuário: 5 bônus/mês → ≈ R$ 1,00/mês de custo por "super indicador".
- Exemplo: 300 cadastros via indicação em 2 meses → ≈ R$ 120 de Lyria (pior caso, todos usam o saldo).

## Riscos e próximos passos

- **Farm de contas:** o bônus é dado no cadastro (só exige OTP de e-mail). Alguém pode criar e-mails
  descartáveis para acumular saldo. Mitigação já existente: limite de 3/mês por quem indica (o convidado só ganha dentro do teto), bloqueio de apelido "+" e de e-mail temporário no cadastro (email-guard.ts).
  Próximo passo se o custo subir: só creditar quem indicou quando o amigo **concluir a primeira
  música**, ou bloquear domínios de e-mail descartável.
- **Monitorar** em `/admin/custos` o volume de `music_generation` semanalmente durante a campanha.
