import { priceAt } from "../types"
// Medição de conversão. Nada carrega nem é enviado antes do aceite no banner de cookies.
// GA4 e Meta Pixel só ligam se VITE_GA_ID / VITE_META_PIXEL_ID existirem no build.
export const GA_ID: string = import.meta.env.VITE_GA_ID || ""
export const META_PIXEL_ID: string = import.meta.env.VITE_META_PIXEL_ID || ""

type AnalyticsWindow = Window & {
  clarity?: (...args: unknown[]) => void
  gtag?: (...args: unknown[]) => void
  dataLayer?: unknown[]
  fbq?: ((...args: unknown[]) => void) & { queue?: unknown[]; callMethod?: (...a: unknown[]) => void; loaded?: boolean; version?: string; push?: unknown }
  _fbq?: unknown
}
const w = () => window as AnalyticsWindow
const consented = () => localStorage.getItem("umamusica_cookie_consent") === "accepted"

function addScript(src: string) {
  const s = document.createElement("script")
  s.async = true
  s.src = src
  document.head.appendChild(s)
}

export function loadAdTags() {
  if (GA_ID && !w().gtag) {
    w().dataLayer = w().dataLayer || []
    w().gtag = function () {
      // o gtag.js exige o objeto `arguments`, não um array
      // eslint-disable-next-line prefer-rest-params
      w().dataLayer!.push(arguments)
    }
    w().gtag!("js", new Date())
    w().gtag!("config", GA_ID)
    addScript(`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`)
  }
  if (META_PIXEL_ID && !w().fbq) {
    const fbq: NonNullable<AnalyticsWindow["fbq"]> = function (...args: unknown[]) {
      if (fbq.callMethod) fbq.callMethod(...args)
      else fbq.queue!.push(args)
    }
    fbq.queue = []
    fbq.loaded = true
    fbq.version = "2.0"
    fbq.push = fbq
    w().fbq = fbq
    w()._fbq = fbq
    addScript("https://connect.facebook.net/en_US/fbevents.js")
    fbq("init", META_PIXEL_ID)
    fbq("track", "PageView")
  }
}

export type ConversionEvent = "criar_clicado" | "login_feito" | "checkout_aberto" | "compra_pix"

const META_NAMES: Partial<Record<ConversionEvent, string>> = {
  login_feito: "CompleteRegistration",
  checkout_aberto: "InitiateCheckout",
  compra_pix: "Purchase",
}
const GA_NAMES: Partial<Record<ConversionEvent, string>> = {
  login_feito: "login",
  checkout_aberto: "begin_checkout",
  compra_pix: "purchase",
}

export function track(event: ConversionEvent, orderId?: string) {
  try {
    if (!consented()) return
    // cada pedido conta uma vez, mesmo com recarga ou nova checagem de status
    if (orderId) {
      const key = `um_evt_${event}_${orderId}`
      if (localStorage.getItem(key)) return
      localStorage.setItem(key, "1")
    }
    const money = event === "compra_pix" || event === "checkout_aberto" ? { value: priceAt(), currency: "BRL" } : {}
    w().clarity?.("event", event)
    w().gtag?.("event", GA_NAMES[event] ?? event, { ...money, ...(orderId ? { transaction_id: orderId } : {}) })
    const meta = META_NAMES[event]
    if (meta) w().fbq?.("track", meta, money)
    else w().fbq?.("trackCustom", event)
  } catch {
    // medição nunca pode quebrar o fluxo de compra
  }
}

// Eventos de comportamento: só para o Clarity, nunca para GA ou Meta.
// Nomes e valores fixos. Nada que a pessoa digitou ou que a identifique.
export type UxEvent =
  | "exemplo_tocado" | "musica_tocada" | "presente_tocado"
  | "duvida_aberta" | "suporte_clicado"
  | "codigo_enviado" | "codigo_reenviado" | "login_falhou"
  | "historia_iniciada" | "compor_liberado" | "audio_enviado" | "audio_falhou" | "chat_falhou" | "chat_limite"
  | "pedido_falhou" | "pagamento_retomado"
  | "pix_gerado" | "pix_falhou" | "pix_copiado" | "pix_expirado"
  | "cupom_aplicado" | "cupom_recusado" | "primeira_gratis_clicada" | "musica_gratis_usada"
  | "letra_exibida" | "letra_aprovada" | "letra_ajustada" | "letra_bloqueada"
  | "geracao_falhou" | "musica_pronta"
  | "feedback_gostei" | "feedback_nao_gostei"
  | "musica_baixada" | "whatsapp_clicado" | "convite_copiado" | "qr_musica_aberto" | "qr_convite_aberto" | "video_enviado" | "video_falhou"

export type Ocasiao = "aniversario" | "casamento" | "namoro" | "mae" | "pai" | "formatura" | "natal" | "amizade" | "homenagem" | "outra"
export type Duvida =
  | "cupom" | "como_funciona" | "musicas_gratis" | "compartilhar" | "dados_pagamento"
  | "guarda_musicas" | "musica_travou" | "login" | "onde_estao" | "landing"
type UxTags = { ocasiao: Ocasiao; duvida: Duvida }

// `onceId` (ex.: id do pedido) conta o evento uma vez; o id fica só no aparelho.
// Não guardar a referência de `clarity`: o script troca a função a cada rota.
export function trackUx(event: UxEvent, onceId?: string) {
  try {
    if (!consented() || !w().clarity) return
    const key = onceId ? `um_ux_${event}_${onceId}` : ""
    if (key && localStorage.getItem(key)) return
    w().clarity!("event", event)
    if (key) localStorage.setItem(key, "1")
  } catch {
    // medição nunca pode quebrar o fluxo
  }
}

export function tagUx<K extends keyof UxTags>(key: K, value: UxTags[K]) {
  try {
    if (!consented()) return
    w().clarity?.("set", key, value)
  } catch {
    // idem
  }
}
