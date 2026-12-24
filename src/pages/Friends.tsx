import React, { useEffect, useState } from "react"
import { Copy, Check, QrCode } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import MobileFrame from "../components/MobileFrame"
import VideoReaction from "../components/VideoReaction"
import { focusRing } from "../components/landing/CtaLink"
import ScreenHeader from "../components/ScreenHeader"
import { trackUx } from "../lib/analytics"
import QrShare from "../components/QrShare"

const REFERRAL_LABELS: Record<string, string> = {
  pending: "aguardando a primeira música paga",
  rewarded: "bônus liberado",
  capped: "passou do limite do mês"
}

export default function Friends() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [copied, setCopied] = useState(false)
  const [showQr, setShowQr] = useState(false)
  const [referredUsers, setReferredUsers] = useState<any[]>([])

  useEffect(() => {
    if (!user) {
      navigate("/login")
      return
    }
    if (!user.session_token) return

    fetch(
      `${import.meta.env.VITE_API_URL || ""}/api/users/me?email=${encodeURIComponent(user.email)}`,
      {
        headers: { Authorization: `Bearer ${user.session_token}` }
      }
    )
      .then((res) => res.json())
      .then((data) => {
        if (data.referredUsers) setReferredUsers(data.referredUsers)
      })
      .catch((err) => console.error("Erro ao carregar indicações:", err))
  }, [user, navigate])

  if (!user) return null

  const refLink = `${window.location.origin}/convite/${user.referral_code}`

  const copyRefLink = () => {
    navigator.clipboard.writeText(refLink).then(() => trackUx("convite_copiado"))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <MobileFrame>
      <div className="flex h-full flex-col overflow-y-auto bg-[#FBF1EA]">
        <ScreenHeader title="Amigos e Indicações" onBack={() => navigate("/menu")} />

        <div className="space-y-4 px-5 pb-8 pt-2">
          <section className="rounded-[28px] bg-white p-5 ring-1 ring-black/5">
            <h2 className="font-display text-[1.5rem] font-bold leading-tight tracking-[-0.04em] text-[#111827]">
              Ganhe músicas grátis
            </h2>
            <p className="mt-2 text-[15px] leading-relaxed text-[#4B3B36]">
              Quando o seu amigo criar a conta pelo seu link e a primeira música
              paga dele ficar pronta,{" "}
              <strong className="text-[#111827]">você e ele ganham 1 música grátis.</strong> Música com
              cupom ou grátis não conta. Até 3 amigos por mês.
            </p>

            <p className="mt-4 text-sm font-semibold text-[#111827]">Seu link de convite</p>
            <p data-clarity-mask="true" className="mt-1 break-all rounded-2xl bg-[#FBF1EA] px-4 py-3 text-sm text-[#4B3B36]">
              {refLink}
            </p>
            <button
              onClick={copyRefLink}
              className={`mt-3 flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#FF5A5F] px-6 text-base font-semibold text-white transition-colors hover:bg-[#e94b50] ${focusRing}`}
            >
              {copied ? <Check className="h-5 w-5" aria-hidden="true" /> : <Copy className="h-5 w-5" aria-hidden="true" />}
              <span aria-live="polite">{copied ? "Link copiado" : "Copiar link"}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                trackUx("qr_convite_aberto")
                setShowQr(true)
              }}
              className={`mt-2 flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-white px-6 text-base font-semibold text-[#111827] ring-1 ring-black/10 transition-colors hover:bg-[#FFF4F2] ${focusRing}`}
            >
              <QrCode className="h-5 w-5" aria-hidden="true" />
              Mostrar QR Code
            </button>
            {showQr && (
              <QrShare
                link={refLink}
                title="Seu convite"
                hint="Peça para o seu amigo apontar a câmera do celular."
                onClose={() => setShowQr(false)}
              />
            )}
          </section>

          <VideoReaction />

          <section className="rounded-[28px] bg-white p-5 ring-1 ring-black/5">
            <h2 className="text-base font-semibold text-[#111827]">
              Amigos Cadastrados ({referredUsers.length})
            </h2>

            {referredUsers.length === 0 ? (
              <p className="mt-2 text-[15px] leading-relaxed text-[#4B3B36]">
                Ninguém se cadastrou usando seu link ainda. Compartilhe o link acima para começar a ganhar músicas grátis!
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-black/5">
                {referredUsers.map((friend) => (
                  <li key={friend.id} className="py-3">
                    <p data-clarity-mask="true" className="break-all text-[15px] font-semibold text-[#111827]">{friend.email}</p>
                    <p className="mt-0.5 text-[13px] text-[#4B3B36]">
                      {new Date(friend.created_at).toLocaleDateString("pt-BR")}
                      {REFERRAL_LABELS[friend.referralStatus] &&
                        ` · ${REFERRAL_LABELS[friend.referralStatus]}`}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </MobileFrame>
  )
}
