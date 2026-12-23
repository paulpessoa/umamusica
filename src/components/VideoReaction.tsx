import React, { useEffect, useState } from "react"
import { Video } from "lucide-react"
import { apiFetch } from "../lib/api"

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
    if (!TYPES.includes(chosen.type)) return setError("Envie um vídeo MP4, MOV ou WebM.")
    if (chosen.size > MAX_BYTES) return setError("O vídeo precisa ter até 50 MB. Envie um trecho mais curto.")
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
    } catch (err: any) {
      setError(err.message || "Não foi possível enviar. Tente de novo.")
    } finally {
      setSending(false)
    }
  }

  if (!state) return null

  return (
    <section className="border border-gray-200 rounded-2xl p-5 space-y-3">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-[#FF5A5F]/10 rounded-xl flex items-center justify-center text-[#FF5A5F] shrink-0">
          <Video className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-sm font-bold text-gray-900">Vídeo da reação vale 3 músicas</h2>
          <p className="text-xs text-gray-500">Uma vez por conta, depois da nossa análise.</p>
        </div>
      </div>

      {sent ? (
        <p role="status" className="text-sm text-emerald-700 bg-emerald-50 rounded-xl p-3">
          Vídeo recebido! Vamos assistir e, se for aprovado, as 3 músicas entram no seu saldo.
        </p>
      ) : state.blocked ? (
        <p className="text-xs text-gray-600 bg-gray-50 rounded-xl p-3">{state.blocked}</p>
      ) : (
        <>
          <p className="text-xs text-gray-600 leading-relaxed">
            Grave a pessoa ouvindo a música pela primeira vez e envie aqui (MP4, MOV ou WebM, até 50 MB).
          </p>
          <input
            type="file"
            accept={TYPES.join(",")}
            aria-label="Vídeo da reação"
            onChange={(e) => pick(e.target.files?.[0])}
            className="block w-full text-xs text-gray-600 file:mr-3 file:rounded-lg file:border-0 file:bg-gray-100 file:px-3 file:py-2 file:text-xs file:font-bold file:text-gray-700"
          />
          <label className="flex items-start gap-2 text-xs text-gray-600 leading-relaxed cursor-pointer">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 w-4 h-4 shrink-0 accent-[#FF5A5F]"
            />
            <span>{state.consentText}</span>
          </label>
          {error && (
            <p role="alert" className="text-xs text-red-700 bg-red-50 rounded-xl p-3">
              {error}
            </p>
          )}
          <button
            onClick={send}
            disabled={!file || !consent || sending}
            className="w-full py-3 rounded-xl bg-[#FF5A5F] text-white text-sm font-bold disabled:opacity-40"
          >
            {sending ? "Enviando..." : "Enviar vídeo"}
          </button>
        </>
      )}
    </section>
  )
}
