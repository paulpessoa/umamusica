// Quem pode abrir, ler e ouvir uma música pronta. O servidor decide aqui; as
// telas só mostram o que a API devolve.
import crypto from "crypto"
import type { SongMetadata } from "./src/types.js"

// plan null = pedido da regra atual: página, letra e link públicos. Um plano que
// não está nesta lista é restrito, inclusive um valor desconhecido.
const OPEN_PLANS: (string | null)[] = [null, "completa"]
const RESTRICTED_DAYS = 30

export interface SongOrder {
  id: string
  status: string
  plan: string | null
  song_metadata: SongMetadata | null
  audio_storage_path: string | null
  created_at: string
  updated_at?: string | null
}

export const isOpenSong = (order: Pick<SongOrder, "plan">) => OPEN_PLANS.includes(order.plan)

export function ownsOrder(
  order: { user_id?: string | null; email?: string | null },
  who: { userId?: string | null; email: string } | null
): boolean {
  if (!who) return false
  return (
    (!!order.user_id && !!who.userId && order.user_id === who.userId) ||
    order.email === who.email.toLowerCase().trim()
  )
}

// O prazo conta da entrega (última atualização do pedido), não da criação: a
// pessoa pode deixar um pedido parado e só terminar semanas depois.
const deadline = (order: SongOrder) =>
  Date.parse(order.updated_at || order.created_at) + RESTRICTED_DAYS * 24 * 60 * 60 * 1000

const sign = (id: string, expires: number, secret: string) =>
  crypto.createHmac("sha256", secret).update(`download:${id}:${expires}`).digest("hex")

/** Endereço do áudio; null quando o prazo já passou. */
export function audioPath(order: SongOrder, secret: string, now = Date.now()): string | null {
  const path = `/api/orders/${order.id}/download`
  if (isOpenSong(order)) return path
  const expires = deadline(order)
  if (!(expires > now)) return null
  return `${path}?exp=${expires}&sig=${sign(order.id, expires, secret)}`
}

function validSignature(id: string, exp: unknown, sig: unknown, secret: string, now: number): boolean {
  if (typeof exp !== "string" || typeof sig !== "string" || !secret) return false
  if (!/^\d{1,16}$/.test(exp) || !/^[0-9a-f]{64}$/.test(sig) || Number(exp) <= now) return false
  return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(sign(id, Number(exp), secret)))
}

/** Música pronta: link aberto, dono dentro do prazo ou link assinado ainda válido. */
export function canDownload(
  order: SongOrder,
  isOwner: boolean,
  query: { exp?: unknown; sig?: unknown },
  secret: string,
  now = Date.now()
): "ok" | "private" | "expired" {
  if (isOpenSong(order)) return "ok"
  if (validSignature(order.id, query.exp, query.sig, secret, now)) return "ok"
  if (!isOwner) return "private"
  return deadline(order) > now ? "ok" : "expired"
}

/** O que a tela recebe de uma música pronta; null se a pessoa não pode abrir. */
export function songView(order: SongOrder, isOwner: boolean, secret: string, now = Date.now()) {
  const open = isOpenSong(order)
  if (!open && !isOwner) return null
  const audioUrl = order.audio_storage_path ? audioPath(order, secret, now) : null
  return {
    id: order.id,
    status: order.status,
    song_metadata:
      open || !order.song_metadata ? order.song_metadata : { ...order.song_metadata, lyrics: "" },
    hasAudio: !!audioUrl,
    audioUrl,
    isOwner,
    canShare: open,
    created_at: order.created_at
  }
}
