export type MusicStatus =
  | "chatting"
  | "pending_payment"
  | "paid"
  | "lyrics_review"
  | "processing"
  | "completed"
  | "failed"
  | "failed_safety"

export interface ChatMessage {
  sender: "user" | "ai"
  text: string
  timestamp: string
  options?: string[] // quick-reply buttons shown below AI message
}

export interface SongMetadata {
  title: string
  lyrics: string
  style: string
  tempo: string
  vibe: string
  artistName: string
  arrangement?: string
  keyMemories: string[]
  dedicatedTo: string
  // Consistency guardrail: preserved across lyric edits so the audio keeps
  // the same musical identity (seed + style tags + instrumental metadata).
  seed?: number
  style_tags?: string[]
  instrumental_metadata?: {
    style: string
    tempo: string
    vibe: string
  }
}

export interface Order {
  id: string
  email: string
  user_id?: string | null
  chat_transcript: ChatMessage[]
  structured_prompt: string | null
  song_metadata: SongMetadata | null
  payment_id: string
  payment_qr: string
  payment_copia_e_cola: string
  status: MusicStatus
  audio_storage_path: string | null // Supabase storage path (never exposed to user)
  hasAudio?: boolean // true when audio_storage_path exists
  audioUrl?: string | null // caminho do áudio na API, com assinatura quando a música é restrita
  isOwner?: boolean
  canShare?: boolean
  upsell_paid: boolean
  video_url: string | null
  created_at: string
  updated_at: string
}

// ─── Preço ───────────────────────────────────────────────────
// Um lugar só para site e API. Fica neste arquivo porque o Render só republica
// quando mudam server.ts, src/types.ts ou package*.json.
export const PRICE_CHANGE_AT = "2027-01-01T00:00:00-03:00"
export const PROMO_PRICE = 1
export const REGULAR_PRICE = 9.9

export function priceAt(date: Date | string | number = Date.now()): number {
  return new Date(date).getTime() < Date.parse(PRICE_CHANGE_AT) ? PROMO_PRICE : REGULAR_PRICE
}

export function formatBRL(value: number): string {
  return `R$ ${value.toFixed(2).replace(".", ",")}`
}
