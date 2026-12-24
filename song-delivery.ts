// Entrega da música pronta por e-mail, com o MP3 anexado quando cabe. A música já
// está salva quando isto roda: nada aqui pode lançar erro nem mexer no pedido.

/** Acima disto o e-mail leva só o link. Maior anexo já testado de ponta a ponta. */
export const MAX_ATTACHMENT_BYTES = 4_500_000

// Espera antes de cada nova tentativa, quando o erro é passageiro.
const RETRY_DELAYS_MS = [5_000, 30_000]

export interface EmailAttachment {
  name: string
  content: string // base64
}

export interface SendResult {
  success: boolean
  /** Ausente quando nem houve resposta (rede ou tempo esgotado). */
  status?: number
  error?: string
}

interface Deps {
  send: (email: { attachment?: EmailAttachment[] }) => Promise<SendResult>
  wait?: (ms: number) => Promise<void>
}

export type DeliveryResult =
  | { delivered: true; attached: boolean }
  | { delivered: false; error: string }

/** Nome do arquivo que a pessoa salva: sem acento nem caractere que quebre o anexo. */
export function songFileName(title: string | null | undefined): string {
  const clean = String(title ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9 _-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80)
    .trim()
  return `${clean || "Minha musica"}.mp3`
}

const isTemporary = (status?: number) => status === undefined || status === 429 || status >= 500

export async function deliverSong(
  song: { title: string | null | undefined; audio: Buffer | null },
  { send, wait = (ms) => new Promise((r) => setTimeout(r, ms)) }: Deps
): Promise<DeliveryResult> {
  try {
    const fits = !!song.audio?.length && song.audio.length <= MAX_ATTACHMENT_BYTES
    let attachment = fits
      ? [{ name: songFileName(song.title), content: song.audio!.toString("base64") }]
      : undefined

    let result: SendResult = { success: false }
    for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
      if (attempt > 0) {
        await wait(RETRY_DELAYS_MS[attempt - 1])
        // Última chance: só o link, que pesa menos.
        if (attempt === RETRY_DELAYS_MS.length) attachment = undefined
      }
      result = await send({ attachment })
      if (!result.success && attachment && !isTemporary(result.status)) {
        // Recusado com anexo: tenta na hora sem ele.
        attachment = undefined
        result = await send({ attachment })
      }
      if (result.success) return { delivered: true, attached: !!attachment }
      if (!isTemporary(result.status)) break
    }
    return { delivered: false, error: result.error || "erro desconhecido" }
  } catch (error: any) {
    return { delivered: false, error: error?.message || String(error) }
  }
}
