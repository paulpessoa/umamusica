**English** | [Português](design-system.pt-BR.md)

# Design system — 1Música

Extracted from the code: [`src/index.css`](../src/index.css) (Tailwind v4 `@theme`), [`src/theme-colors.ts`](../src/theme-colors.ts) (brand palette), and the Tailwind classes used across `src/components` and `src/pages`. There is no component library (no shadcn/MUI); every component is hand-built with Tailwind utilities, `motion` for animation and `lucide-react` for icons.

> **How tokens are applied today.** `theme-colors.ts` documents the palette, but it is not imported by any component and the colors are not registered in the Tailwind `@theme`. Components use arbitrary values such as `bg-[#FF5A5F]` (161 occurrences of the primary color) and Tailwind's default `gray`, `red`, `emerald` and `amber` scales. Moving the palette into `@theme` (e.g. `--color-primary`) would be the natural next step.

## Brand

- **Name and logo:** "1Música" — a rounded `#FF5A5F` tile with the lucide `Music` icon, followed by the word mark `1` + `Música` (the second part in primary color). On the desktop brand panel the mark is followed by a pulsing emerald "= R$ 1 real" tag.
- **Personality:** warm, affectionate, gift-like. Light backgrounds, soft pink tints, rounded shapes and a single strong coral accent.

## Color tokens

### Brand palette (`src/theme-colors.ts`)

| Token | Hex | Usage in the UI |
|---|---|---|
| `primary` | `#FF5A5F` | Primary buttons, user chat bubbles, links, focus rings, logo tile, timers, active states |
| `primaryDark` | `#e04f53` | Hover/pressed state of primary buttons (an ad-hoc `#e0484d` also appears 4 times) |
| `primaryLight` | `#FFE4E4` | Fills in the inline illustrations |
| `primaryMuted` | `#FFF4F2` | Background of the desktop brand panel in `MobileFrame` |
| `secondary` | `#4CAF50` | Pix illustration (stroke) |
| `secondaryLight` | `#E8F5E9` | Pix illustration (fill) |
| `secondaryDark` | `#388E3C` | Defined, not used in components |
| `tertiary` / `tertiaryLight` / `tertiaryDark` | `#FF9800` / `#FFF7ED` / `#F57C00` | Defined for illustrations; orange is used in admin alert e-mails, not in the app UI |
| `gray50` … `gray900` | `#F9FAFB` … `#111827` | Same values as Tailwind's default gray scale |
| `success` / `warning` / `error` | `#10B981` / `#F59E0B` / `#EF4444` | Defined; the UI uses Tailwind `emerald`, `amber` and `red` utilities instead |

### Other colors in use

| Value | Where |
|---|---|
| `#FFF0F0` | Soft pink surface: icon containers, login header gradient, quick-reply hover, OTP box in e-mails |
| `#FFD0D0`, `#FFB0B2`, `#FFB8B8`, `#FFFDF9` | Details inside illustrations and highlight surfaces |
| Tailwind `gray-50` / `gray-100` / `gray-200` | Input and card surfaces, borders and dividers |
| Tailwind `gray-400` / `gray-500` / `gray-700` / `gray-800` / `gray-900` | Captions, body text, headings |
| Tailwind `red-50` / `red-100` / `red-500` / `red-700` | Error messages and destructive actions |
| Tailwind `emerald-50` … `emerald-800` | Success states, price tag, credits |
| Tailwind `amber-50` / `amber-100` / `amber-600` | Pix countdown, coupon card, safety-block state (`failed_safety`) |
| `gray-900` with white text | Persistent `MiniPlayer` bar |

### Brand shadows

| Value | Usage |
|---|---|
| `shadow-[0_4px_14px_rgba(255,90,95,0.3)]` | Primary CTA at rest (coral glow) |
| `shadow-[0_6px_20px_rgba(255,90,95,0.4)]` | Primary CTA on hover |
| `shadow-[0_8px_25px_rgba(255,90,95,0.35)]` | Featured CTA |
| `shadow-sm` (most common), `shadow-md`, `shadow-2xl` | Cards and chat bubbles; logo tile; modals and cookie banner |

## Typography

| Role | Font | Source |
|---|---|---|
| Sans (`--font-sans`) | **Inter** 400–900, then `ui-sans-serif, system-ui` | Google Fonts import in `index.css` |
| Mono (`--font-mono`) | **JetBrains Mono** 400/500/700, then `ui-monospace` | Used for timestamps, countdowns, codes and numbers |

Scale (Tailwind defaults, ordered by frequency):

| Class | Typical use |
|---|---|
| `text-5xl font-extrabold` | Desktop hero headline with typing animation ("Suas palavras viram música / memória / presente …") |
| `text-2xl font-bold` / `text-3xl` | Page titles (e.g. "Qual seu e-mail?") |
| `text-lg` / `text-xl` | Card titles, song titles, OTP digits (`text-xl font-bold`) |
| `text-sm` | Body text, chat bubbles, buttons |
| `text-xs` (most used, 102×) | Secondary text, labels, chips, helper and error text |
| `text-[10px]` / `text-[11px]` | Chat timestamps (`font-mono`), badges, footers |

Weights: `font-bold` is the default emphasis (126×); `font-black` is reserved for the logo; `font-semibold` for chips and error boxes.

## Spacing, radius and layout

- **Spacing:** Tailwind's 4 px scale. Screens use `px-5`/`px-6` horizontal padding; vertical rhythm with `space-y-4` / `space-y-6`.
- **Radius:**

| Class | Usage |
|---|---|
| `rounded-xl` (12 px) | Inputs, primary buttons, OTP boxes, icon tiles |
| `rounded-2xl` (16 px) | Cards, chat bubbles (with `rounded-br-none` for the user, `rounded-bl-none` for the AI), error boxes |
| `rounded-3xl` (24 px) | Modals / bottom sheets |
| `rounded-full` | Quick-reply chips, avatars, play buttons, progress bars, pills |

- **Layout shell (`MobileFrame`):** below `lg` the app is a single full-height column with a sticky translucent header (`bg-white/95 backdrop-blur-md`). From `lg` (1024 px) the screen splits in two halves: a brand panel on the left (`#FFF4F2`, logo, hero headline, feature list) and the app column on the right.

## Breakpoints

Tailwind v4 defaults (no custom breakpoints): `sm` 640 px, `md` 768 px, `lg` 1024 px. In practice:

- `sm` — modals switch from bottom sheet (`items-end`) to centered dialog (`sm:items-center`, `sm:max-w-md`).
- `md` — cookie banner and legal pages get larger text/positioning.
- `lg` — two-column desktop layout, desktop-only header links, mini player positioning.

## Dark mode

Not supported: there are no `dark:` variants and no theme toggle. The UI is light-only.

## Motion

- `motion` (`motion/react`, and `framer-motion` imports in `Home.tsx` / `Login.tsx`) for entrance animations (`opacity` + small `y`/`x` offsets, ~0.3 s), `AnimatePresence` for modals, route loader and cookie banner.
- Tailwind `animate-bounce` for the typing indicator (three coral dots with staggered delays), `animate-pulse` for skeletons and the expiring OTP timer.
- Generation screen: rotating instrument icons (every 1 s) and rotating status phrases (every 4.5 s).
- `active:scale-[0.98]` / `active:scale-95` tactile feedback on buttons and chips.

## Iconography and illustrations

- **Icons:** `lucide-react` — e.g. `Music`, `Mic`/`MicOff`, `Send`, `Play`/`Pause`, `Download`, `Share2`, `Copy`, `Check`, `Gift`, `Users`, `Trash2`, `Mail`, `Shield`, `Cookie`, `AlertCircle`, `Loader2`. Typical sizes `w-4 h-4` to `w-6 h-6`.
- **Illustrations:** small inline SVGs (`IllustrationChat`, `IllustrationPix`, `IllustrationDownload`, 44×44 viewBox) drawn in the brand colors. `theme-colors.ts` also provides `adaptSvgColors()` and a color mapping to recolor third-party illustrations (unDraw, Lottie) into the palette.

## Core components

| Component | File | Variants / notes |
|---|---|---|
| Primary button | used in pages/sections | `bg-[#FF5A5F] text-white rounded-xl py-4 font-medium` + coral shadow; disabled `opacity-70`, no shadow; loading label swaps to "Afinando os instrumentos..." while the API wakes up |
| Secondary / ghost button | Login, Menu | `bg-gray-50 rounded-full` icon buttons (back arrow); text links in primary color |
| Text input | Login, Checkout (coupon) | `bg-gray-50 border-gray-200 rounded-xl px-4 py-4`, `focus:ring-2 focus:ring-[#FF5A5F]` |
| OTP input | `pages/Login.tsx` | 6 boxes `w-12 h-14`, numeric `inputMode`, auto-advance, backspace navigation, paste support, auto-submit on the 6th digit |
| Chat bubble | `components/ChatSection.tsx` | User: coral fill, white text, `rounded-br-none`. AI: `bg-gray-50 border-gray-100`, `rounded-bl-none`. Timestamp in mono 10 px |
| Quick-reply chip | `ChatSection.tsx` | `rounded-full border-[#FF5A5F]/30 text-[#FF5A5F] text-xs font-semibold`, only on the latest AI message |
| Typing indicator | `ChatSection.tsx` | Three bouncing coral dots |
| Voice button | `ChatSection.tsx` | Toggles `Mic` / `MicOff` while recording |
| Pix checkout card | `components/CheckoutSection.tsx` | QR image, copy-paste field with copy feedback, countdown, coupon field, "use free song" action |
| Song / player screen | `components/SuccessSection.tsx`, `AudioPlayer.tsx` | States: skeleton (vinyl placeholder), composing, lyrics review (editable textarea), processing (rotating instruments), failed_safety, failed, completed (player, lyrics, download, WhatsApp share, like/dislike feedback) |
| Mini player | `components/MiniPlayer.tsx` | Fixed bottom bar, dark (`bg-gray-900`), seek bar |
| Modal / bottom sheet | `DeleteMusicModal.tsx`, `DeleteAccountModal.tsx` | `bg-black/50` overlay, `rounded-3xl p-6 shadow-2xl`, bottom sheet on mobile, centered from `sm` |
| Cookie banner | `components/CookieBanner.tsx` | Floating translucent card, accept/decline stored in `localStorage` |
| Route loader | `components/RouteLoader.tsx` | Animated overlay between routes |
| Error box | Login, Checkout | `bg-red-50 border-red-100 text-red-600 rounded-xl text-xs font-semibold` |

## Accessibility notes

- `<html lang="pt-BR">`; inputs use proper `type="email"` and `inputMode="numeric"`; focus rings on inputs (`focus:ring-2`).
- Global CSS gives every clickable element `cursor: pointer` and disabled elements `cursor: not-allowed`.
- Only 4 `aria-label`s in the codebase (seek bar, like/dislike, logo link). Several icon-only buttons (back arrow, mic, send, copy) have no accessible name.
- White text on `#FF5A5F` has a contrast ratio of about **3.0:1** — enough for large/bold text (WCAG AA large) but below 4.5:1 for small text such as `text-xs` chips and links.
- No `prefers-reduced-motion` handling for the typing headline, rotating icons or bouncing dots.
- The OTP countdown and chat updates are not announced (no `aria-live` regions).

## Voice and tone

- **Language:** Brazilian Portuguese, informal "você", short sentences.
- **Warm and musical:** loading copy uses music metaphors — "Afinando os instrumentos...", "Compondo versos rimados... ✍️", "Estruturando refrões e harmonias... 🎵", "Preparando seu presente... 🎁".
- **Emojis as affordances:** the first chat message offers occasions with emojis ("💑 Homenagem romântica", "👩‍👦 Presente para a mãe", "⚽ Paixão pelo time de futebol").
- **AI persona:** the "Compositor Virtual" system prompt asks for a warm, creative interviewer that adapts to the user's style (relaxed with emoji users, polished with formal ones), asks one question at a time and never talks about price.
- **Friendly limits:** errors and limits explain what to do next (e.g. the daily AI cap message suggests finishing the song with "Finalizar e Compor").
