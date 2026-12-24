import React, { useEffect, useState } from "react"
import { apiFetch } from "../lib/api"
import { trackUx } from "../lib/analytics"
import { focusRing } from "./landing/CtaLink"

const MAX_BYTES = 50 * 1024 * 1024
const TYPES = ["video/mp4", "video/quicktime", "video/webm"]

export default function VideoReaction() {
  const [state, setState] = useState<{ blocked: string | null; consentText: string } | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [consent, setConsent] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState("")
  const [sent, setSent] = useState(false)

  useEffect(() => {
    apiFetch("/api/videos/me")
      .then((res) => (res.ok ? res.json() : null))
      .then(setState)
      .catch(() => {})
  }, [])

  const pick = (chosen: File | undefined) => {
    setError("")
    setFile(null)
    if (!chosen) return
    const refused = !TYPES.includes(chosen.type)
      ? "Envie um vídeo MP4, MOV ou WebM."
      : chosen.size > MAX_BYTES
        ? "O vídeo precisa ter até 50 MB. Envie um trecho mais curto."
        : ""
    if (refused) {
      trackUx("video_falhou")
      return setError(refused)
    }
    setFile(chosen)
  }

  const post = async (path: string, body: object) => {
    const res = await apiFetch(path, { method: "POST", body: JSON.stringify(body) })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) throw new Error(data.error || "Não foi possível enviar. Tente de novo.")
    return data
  }

  const send = async () => {
    if (!file || !consent) return
    setSending(true)
    setError("")
    try {
      const { uploadUrl, path } = await post("/api/videos/upload-url", {
        contentType: file.type,
        size: file.size
      })
      const upload = await fetch(uploadUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file
      })
      if (!upload.ok) throw new Error("O envio do arquivo falhou. Confira a internet e tente de novo.")
      await post("/api/videos", { path, consent: true })
      setSent(true)
      trackUx("video_enviado")
    } catch (err: any) {
      setError(err.message || "Não foi possível enviar. Tente de novo.")
      trackUx("video_falhou")
    } finally {
      setSending(false)
    }
  }

  if (!state) return null

  return (
    <section className="space-y-3 rounded-[28px] bg-white p-5 ring-1 ring-black/5">
      <div>
        <h2 className="font-display text-[1.5rem] font-bold leading-tight tracking-[-0.04em] text-[#111827]">
          Vídeo da reação vale 3 músicas
        </h2>
        <p className="mt-1 text-[13px] text-[#4B3B36]">Uma vez por conta, depois da nossa análise.</p>
      </div>

      {sent ? (
        <p role="status" className="rounded-2xl bg-emerald-50 p-4 text-[15px] text-emerald-800">
          Vídeo recebido! Vamos assistir e, se for aprovado, as 3 músicas entram no seu saldo.
        </p>
      ) : state.blocked ? (
        <p className="rounded-2xl bg-[#FBF1EA] p-4 text-[15px] text-[#4B3B36]">{state.blocked}</p>
      ) : (
        <>
          <p className="text-[15px] leading-relaxed text-[#4B3B36]">
            Grave a pessoa ouvindo a música pela primeira vez e envie aqui (MP4, MOV ou WebM, até 50 MB).
          </p>
          <input
            type="file"
            accept={TYPES.join(",")}
            aria-label="Vídeo da reação"
            onChange={(e) => pick(e.target.files?.[0])}
            className="block w-full text-sm text-[#4B3B36] file:mr-3 file:min-h-11 file:cursor-pointer file:rounded-full file:border-0 file:bg-[#111827] file:px-5 file:text-sm file:font-semibold file:text-white"
          />
          <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-[#4B3B36]">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 accent-[#FF5A5F]"
            />
            <span>{state.consentText}</span>
          </label>
          {error && (
            <p role="alert" className="rounded-2xl bg-rose-50 p-4 text-sm text-rose-700">
              {error}
            </p>
          )}
          <button
            onClick={send}
            disabled={!file || !consent || sending}
            className={`min-h-12 w-full cursor-pointer rounded-full bg-[#111827] px-6 text-base font-semibold text-white transition-colors hover:bg-black disabled:cursor-default disabled:opacity-40 ${focusRing}`}
          >
            {sending ? "Enviando..." : "Enviar vídeo"}
          </button>
        </>
      )}
    </section>
  )
}
