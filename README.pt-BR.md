# 1Música

[English](README.md) · Português

Aplicação web que transforma uma história pessoal em uma música gerada por IA. A pessoa conta a história num chat (texto ou voz), revisa a letra e recebe o áudio. Cada música custa R$ 1,00 no Pix, ou usa um crédito grátis ganho ao convidar um amigo. É para quem quer presentear alguém com uma música.

Ao vivo: https://umamusica.vercel.app · [Desenho do sistema](docs/SYSTEM_DESIGN.md) (em inglês)

| Início (desktop) | Início (celular) | Login (celular) |
|:---:|:---:|:---:|
| <img src="docs/screenshots/home-desktop.png" alt="Página inicial no desktop" width="520"> | <img src="docs/screenshots/home-mobile.png" alt="Página inicial no celular" width="180"> | <img src="docs/screenshots/login-mobile.png" alt="Login por e-mail no celular" width="180"> |

<details>
<summary>Demonstração gravada do chat e do perfil (ambiente local)</summary>

![Entrevista no chat e tela de perfil](assets/demo-umamusica.gif)

</details>

## Funcionalidades

- Entrevista por chat que coleta nomes, memórias e estilo, com mensagens de voz transcritas pelo Whisper na Groq.
- Rascunho da letra, que pode ser editado antes de gerar o áudio.
- Geração do áudio com o Google Lyria. Pedidos com cupom ou pagamento simulado recebem um arquivo de exemplo.
- Pagamento Pix pelo Mercado Pago, com webhook e conciliação de pagamentos pendentes.
- Créditos por indicação ("um amigo, uma música") e cupons.
- Login sem senha, com código de 6 dígitos por e-mail (Brevo).
- Página compartilhável para músicas prontas.
- Teto diário de custo de IA por usuário e painel de custos para admin (`/admin/custos`).

## Stack

React 19, Vite 6, TypeScript, Tailwind CSS 4, React Router, Express 4, Supabase (Postgres e Storage), Groq, Google GenAI (Gemini e Lyria), Mercado Pago, Brevo, Playwright. Frontend na Vercel; o backend tem um blueprint do Render (`render.yaml`).

## Como rodar

Requisitos: Node.js 24 (ver `.nvmrc`) e um projeto no Supabase.

```bash
npm install
cp .env.example .env
npm run dev        # http://localhost:3000, API e Vite no mesmo processo
```

Variáveis principais:

| Variável | Para quê |
|---|---|
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Banco e arquivos (só no servidor) |
| `GROQ_API_KEY`, `GEMINI_API_KEY` | Chat, transcrição, letra e áudio |
| `ML_TOKEN`, `MP_WEBHOOK_SECRET` | Pix e assinatura do webhook |
| `BREVO_API_KEY`, `BREVO_SENDER_EMAIL` | Código de login e e-mail de entrega |
| `ADMIN_EMAILS` | Destinatários de alertas e acesso ao painel; sem valor padrão |
| `FRONTEND_URL`, `API_URL`, `VITE_API_URL` | Links, CORS e endereço da API |

O repositório não tem o schema completo do banco: `supabase/migrations/` só guarda alterações incrementais, então não dá para recriar o ambiente do zero com ele.

## Verificações

```bash
npm run lint       # tsc --noEmit
npm run build
npm test           # Playwright, precisa dos navegadores instalados
```

A CI roda a checagem de tipos e a build em pull requests e na `main`.

## Estado e próximos passos

O site está publicado. O fluxo completo depende de serviços externos e não foi exercitado na escrita deste documento. Próximos passos:

- Versionar o schema completo do banco.
- Dividir o `server.ts` (um arquivo único com todas as rotas e rotinas) em rotas e serviços.
- Parar de gravar os cabeçalhos da requisição no log de erros.
- Criar testes abaixo do nível ponta a ponta.

Backlog e histórico de correções: [docs/PLANO-MELHORIAS.md](docs/PLANO-MELHORIAS.md). Modelo de indicação: [docs/MODELO-UM-AMIGO-UMA-MUSICA.md](docs/MODELO-UM-AMIGO-UMA-MUSICA.md).
