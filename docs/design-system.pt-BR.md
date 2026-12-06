[English](design-system.md) | **Português**

# Design system — 1Música

Extraído do código: [`src/index.css`](../src/index.css) (`@theme` do Tailwind v4), [`src/theme-colors.ts`](../src/theme-colors.ts) (paleta da marca) e as classes Tailwind usadas em `src/components` e `src/pages`. Não há biblioteca de componentes (nem shadcn, nem MUI); todos os componentes são feitos à mão com utilitários do Tailwind, `motion` para animação e `lucide-react` para ícones.

> **Como os tokens são aplicados hoje.** O `theme-colors.ts` documenta a paleta, mas nenhum componente o importa e as cores não estão registradas no `@theme` do Tailwind. Os componentes usam valores arbitrários como `bg-[#FF5A5F]` (161 ocorrências da cor primária) e as escalas padrão `gray`, `red`, `emerald` e `amber` do Tailwind. Levar a paleta para o `@theme` (ex.: `--color-primary`) seria o próximo passo natural.

## Marca

- **Nome e logo:** "1Música" — um bloco arredondado `#FF5A5F` com o ícone `Music` do lucide, seguido do logotipo `1` + `Música` (a segunda parte na cor primária). No painel de marca do desktop o logo vem seguido de uma etiqueta verde pulsante "= R$ 1 real".
- **Personalidade:** calorosa, afetiva, com cara de presente. Fundos claros, tons de rosa suaves, formas arredondadas e um único acento coral forte.

## Tokens de cor

### Paleta da marca (`src/theme-colors.ts`)

| Token | Hex | Uso na interface |
|---|---|---|
| `primary` | `#FF5A5F` | Botões primários, balões de chat do usuário, links, anéis de foco, bloco do logo, timers, estados ativos |
| `primaryDark` | `#e04f53` | Hover/pressionado dos botões primários (um tom avulso, `#e0484d`, também aparece 4 vezes) |
| `primaryLight` | `#FFE4E4` | Preenchimentos das ilustrações inline |
| `primaryMuted` | `#FFF4F2` | Fundo do painel de marca no desktop (`MobileFrame`) |
| `secondary` | `#4CAF50` | Ilustração do Pix (contorno) |
| `secondaryLight` | `#E8F5E9` | Ilustração do Pix (preenchimento) |
| `secondaryDark` | `#388E3C` | Definido, não usado nos componentes |
| `tertiary` / `tertiaryLight` / `tertiaryDark` | `#FF9800` / `#FFF7ED` / `#F57C00` | Definidos para ilustrações; o laranja aparece nos e-mails de alerta do admin, não na interface |
| `gray50` … `gray900` | `#F9FAFB` … `#111827` | Mesmos valores da escala gray padrão do Tailwind |
| `success` / `warning` / `error` | `#10B981` / `#F59E0B` / `#EF4444` | Definidos; a interface usa os utilitários `emerald`, `amber` e `red` do Tailwind |

### Outras cores em uso

| Valor | Onde |
|---|---|
| `#FFF0F0` | Superfície rosa suave: fundo de ícones, gradiente do topo do login, hover das respostas rápidas, caixa do OTP nos e-mails |
| `#FFD0D0`, `#FFB0B2`, `#FFB8B8`, `#FFFDF9` | Detalhes das ilustrações e superfícies de destaque |
| Tailwind `gray-50` / `gray-100` / `gray-200` | Superfícies de inputs e cards, bordas e divisores |
| Tailwind `gray-400` / `gray-500` / `gray-700` / `gray-800` / `gray-900` | Legendas, texto corrido, títulos |
| Tailwind `red-50` / `red-100` / `red-500` / `red-700` | Mensagens de erro e ações destrutivas |
| Tailwind `emerald-50` … `emerald-800` | Estados de sucesso, etiqueta de preço, créditos |
| Tailwind `amber-50` / `amber-100` / `amber-600` | Contagem regressiva do Pix, card de cupom, estado de bloqueio de segurança (`failed_safety`) |
| `gray-900` com texto branco | Barra fixa do `MiniPlayer` |

### Sombras da marca

| Valor | Uso |
|---|---|
| `shadow-[0_4px_14px_rgba(255,90,95,0.3)]` | CTA primário em repouso (brilho coral) |
| `shadow-[0_6px_20px_rgba(255,90,95,0.4)]` | CTA primário no hover |
| `shadow-[0_8px_25px_rgba(255,90,95,0.35)]` | CTA em destaque |
| `shadow-sm` (mais comum), `shadow-md`, `shadow-2xl` | Cards e balões de chat; bloco do logo; modais e banner de cookies |

## Tipografia

| Papel | Fonte | Origem |
|---|---|---|
| Sans (`--font-sans`) | **Inter** 400–900, depois `ui-sans-serif, system-ui` | Import do Google Fonts no `index.css` |
| Mono (`--font-mono`) | **JetBrains Mono** 400/500/700, depois `ui-monospace` | Horários, contagens regressivas, códigos e números |

Escala (padrão do Tailwind, por frequência):

| Classe | Uso típico |
|---|---|
| `text-5xl font-extrabold` | Headline do desktop com animação de digitação ("Suas palavras viram música / memória / presente …") |
| `text-2xl font-bold` / `text-3xl` | Títulos de página (ex.: "Qual seu e-mail?") |
| `text-lg` / `text-xl` | Títulos de card, nomes de música, dígitos do OTP (`text-xl font-bold`) |
| `text-sm` | Texto corrido, balões de chat, botões |
| `text-xs` (o mais usado, 102×) | Texto secundário, rótulos, chips, ajuda e erro |
| `text-[10px]` / `text-[11px]` | Horário das mensagens (`font-mono`), badges, rodapés |

Pesos: `font-bold` é a ênfase padrão (126×); `font-black` fica para o logo; `font-semibold` para chips e caixas de erro.

## Espaçamento, raio e layout

- **Espaçamento:** escala de 4 px do Tailwind. As telas usam `px-5`/`px-6` na horizontal e ritmo vertical com `space-y-4` / `space-y-6`.
- **Raio:**

| Classe | Uso |
|---|---|
| `rounded-xl` (12 px) | Inputs, botões primários, caixas do OTP, blocos de ícone |
| `rounded-2xl` (16 px) | Cards, balões de chat (com `rounded-br-none` para o usuário e `rounded-bl-none` para a IA), caixas de erro |
| `rounded-3xl` (24 px) | Modais / bottom sheets |
| `rounded-full` | Chips de resposta rápida, avatares, botões de play, barras de progresso, pílulas |

- **Estrutura (`MobileFrame`):** abaixo de `lg` o app é uma coluna única de altura total com header fixo translúcido (`bg-white/95 backdrop-blur-md`). A partir de `lg` (1024 px) a tela se divide em duas metades: painel de marca à esquerda (`#FFF4F2`, logo, headline, lista de benefícios) e a coluna do app à direita.

## Breakpoints

Padrões do Tailwind v4 (sem breakpoints customizados): `sm` 640 px, `md` 768 px, `lg` 1024 px. Na prática:

- `sm` — modais deixam de ser bottom sheet (`items-end`) e viram diálogo centralizado (`sm:items-center`, `sm:max-w-md`).
- `md` — banner de cookies e páginas legais ganham texto/posição maiores.
- `lg` — layout de duas colunas, links do header só no desktop, posicionamento do mini player.

## Modo escuro

Não existe: não há variantes `dark:` nem seletor de tema. A interface é só clara.

## Movimento

- `motion` (`motion/react`, e imports de `framer-motion` em `Home.tsx` / `Login.tsx`) para animações de entrada (`opacity` + pequenos deslocamentos em `y`/`x`, ~0,3 s) e `AnimatePresence` em modais, loader de rota e banner de cookies.
- `animate-bounce` do Tailwind no indicador de digitação (três pontos coral com atraso escalonado), `animate-pulse` nos skeletons e no timer do OTP perto de expirar.
- Tela de geração: ícones de instrumentos girando (a cada 1 s) e frases de status alternando (a cada 4,5 s).
- Feedback tátil `active:scale-[0.98]` / `active:scale-95` em botões e chips.

## Ícones e ilustrações

- **Ícones:** `lucide-react` — ex.: `Music`, `Mic`/`MicOff`, `Send`, `Play`/`Pause`, `Download`, `Share2`, `Copy`, `Check`, `Gift`, `Users`, `Trash2`, `Mail`, `Shield`, `Cookie`, `AlertCircle`, `Loader2`. Tamanhos típicos de `w-4 h-4` a `w-6 h-6`.
- **Ilustrações:** SVGs inline pequenos (`IllustrationChat`, `IllustrationPix`, `IllustrationDownload`, viewBox 44×44) nas cores da marca. O `theme-colors.ts` também oferece `adaptSvgColors()` e um mapa de cores para recolorir ilustrações de terceiros (unDraw, Lottie) na paleta.

## Componentes principais

| Componente | Arquivo | Variantes / observações |
|---|---|---|
| Botão primário | páginas/seções | `bg-[#FF5A5F] text-white rounded-xl py-4 font-medium` + sombra coral; desabilitado `opacity-70` e sem sombra; o rótulo de carregamento vira "Afinando os instrumentos..." enquanto a API acorda |
| Botão secundário / ghost | Login, Menu | Botões de ícone `bg-gray-50 rounded-full` (voltar); links de texto na cor primária |
| Campo de texto | Login, Checkout (cupom) | `bg-gray-50 border-gray-200 rounded-xl px-4 py-4`, `focus:ring-2 focus:ring-[#FF5A5F]` |
| Campo de OTP | `pages/Login.tsx` | 6 caixas `w-12 h-14`, `inputMode` numérico, avanço automático, navegação com backspace, suporte a colar, envio automático no 6º dígito |
| Balão de chat | `components/ChatSection.tsx` | Usuário: fundo coral, texto branco, `rounded-br-none`. IA: `bg-gray-50 border-gray-100`, `rounded-bl-none`. Horário em mono 10 px |
| Chip de resposta rápida | `ChatSection.tsx` | `rounded-full border-[#FF5A5F]/30 text-[#FF5A5F] text-xs font-semibold`, só na última mensagem da IA |
| Indicador de digitação | `ChatSection.tsx` | Três pontos coral pulando |
| Botão de voz | `ChatSection.tsx` | Alterna `Mic` / `MicOff` durante a gravação |
| Card de checkout Pix | `components/CheckoutSection.tsx` | Imagem do QR, campo copia-e-cola com feedback de cópia, contagem regressiva, campo de cupom, ação "usar música grátis" |
| Tela da música / player | `components/SuccessSection.tsx`, `AudioPlayer.tsx` | Estados: skeleton (disco de vinil), compondo, revisão da letra (textarea editável), processando (instrumentos girando), failed_safety, failed, completed (player, letra, download, compartilhar no WhatsApp, gostei/não gostei) |
| Mini player | `components/MiniPlayer.tsx` | Barra fixa no rodapé, escura (`bg-gray-900`), barra de progresso |
| Modal / bottom sheet | `DeleteMusicModal.tsx`, `DeleteAccountModal.tsx` | Overlay `bg-black/50`, `rounded-3xl p-6 shadow-2xl`, bottom sheet no celular e centralizado a partir de `sm` |
| Banner de cookies | `components/CookieBanner.tsx` | Card flutuante translúcido; aceitar/recusar fica salvo no `localStorage` |
| Loader de rota | `components/RouteLoader.tsx` | Overlay animado entre rotas |
| Caixa de erro | Login, Checkout | `bg-red-50 border-red-100 text-red-600 rounded-xl text-xs font-semibold` |

## Acessibilidade

- `<html lang="pt-BR">`; inputs com `type="email"` e `inputMode="numeric"` corretos; anel de foco nos inputs (`focus:ring-2`).
- O CSS global dá `cursor: pointer` a tudo que é clicável e `cursor: not-allowed` aos elementos desabilitados.
- Só existem 4 `aria-label` no código (barra de progresso, gostei/não gostei, link do logo). Vários botões só de ícone (voltar, microfone, enviar, copiar) não têm nome acessível.
- Texto branco sobre `#FF5A5F` tem contraste de cerca de **3,0:1** — suficiente para texto grande/negrito (WCAG AA texto grande), mas abaixo de 4,5:1 para texto pequeno como chips e links em `text-xs`.
- Não há tratamento de `prefers-reduced-motion` na headline digitada, nos ícones girando nem nos pontos pulando.
- A contagem regressiva do OTP e as novas mensagens do chat não são anunciadas (sem regiões `aria-live`).

## Voz e tom

- **Idioma:** português do Brasil, "você" informal, frases curtas.
- **Caloroso e musical:** os textos de carregamento usam metáforas musicais — "Afinando os instrumentos...", "Compondo versos rimados... ✍️", "Estruturando refrões e harmonias... 🎵", "Preparando seu presente... 🎁".
- **Emojis como atalhos:** a primeira mensagem do chat oferece ocasiões com emoji ("💑 Homenagem romântica", "👩‍👦 Presente para a mãe", "⚽ Paixão pelo time de futebol").
- **Persona da IA:** o system prompt do "Compositor Virtual" pede um entrevistador caloroso e criativo que se adapta ao estilo do usuário (descontraído com quem usa emoji, polido com quem é formal), faz uma pergunta por vez e nunca fala de preço.
- **Limites amigáveis:** erros e limites explicam o próximo passo (ex.: a mensagem do teto diário de IA sugere finalizar a música com "Finalizar e Compor").
