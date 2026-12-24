import React, { useCallback, useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import MobileFrame from "../components/MobileFrame"
import { apiFetch } from "../lib/api"
import { focusRing } from "../components/landing/CtaLink"
import ScreenHeader from "../components/ScreenHeader"

type Status = "ativo" | "agendado" | "esgotado" | "expirado"
interface Coupon {
  code: string
  description: string
  startsAt: string | null
  expiresAt: string | null
  status: Status
}

const LABELS: Record<Status, { text: string; style: string }> = {
  ativo: { text: "Ativo", style: "bg-emerald-50 text-emerald-700" },
  agendado: { text: "Em breve", style: "bg-amber-50 text-amber-800" },
  esgotado: { text: "Esgotado", style: "bg-gray-100 text-gray-600" },
  expirado: { text: "Encerrado", style: "bg-gray-100 text-gray-600" }
}

const day = (iso: string) => new Date(iso).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })

function validity(c: Coupon): string {
  if (c.startsAt && c.expiresAt) return `De ${day(c.startsAt)} a ${day(c.expiresAt)}`
  if (c.expiresAt) return `Até ${day(c.expiresAt)}`
  if (c.startsAt) return `A partir de ${day(c.startsAt)}`
  return "Sem data para acabar"
}

export default function Coupons() {
  const navigate = useNavigate()
  const [coupons, setCoupons] = useState<Coupon[] | null>(null)
  const [failed, setFailed] = useState(false)

  const load = useCallback(async () => {
    setFailed(false)
    try {
      const res = await apiFetch("/api/coupons")
      if (!res.ok) throw new Error()
      const data = await res.json()
      setCoupons(data.coupons ?? [])
    } catch {
      setFailed(true)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  // ativos primeiro, encerrados por último
  const order: Status[] = ["ativo", "agendado", "esgotado", "expirado"]
  const sorted = [...(coupons ?? [])].sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status))

  return (
    <MobileFrame>
      <div className="flex h-full flex-col overflow-y-auto bg-[#FBF1EA]">
        <ScreenHeader title="Cupons" onBack={() => navigate(-1)} />

        <div className="space-y-4 px-5 pb-8 pt-2">
          {failed ? (
            <div role="alert" className="space-y-3 rounded-[28px] bg-white p-5 text-center ring-1 ring-black/5">
              <p className="text-[15px] text-[#4B3B36]">Não foi possível carregar os cupons.</p>
              <button
                onClick={load}
                className={`min-h-12 cursor-pointer rounded-full bg-[#FF5A5F] px-6 text-base font-semibold text-white hover:bg-[#e94b50] ${focusRing}`}
              >
                Tentar de novo
              </button>
            </div>
          ) : coupons === null ? (
            <p role="status" className="py-4 text-center text-base text-[#4B3B36]">Carregando cupons...</p>
          ) : sorted.length === 0 ? (
            <p className="rounded-[28px] bg-white p-5 text-center text-[15px] text-[#4B3B36] ring-1 ring-black/5">
              Nenhum cupom no momento.
            </p>
          ) : (
            <ul className="space-y-3">
              {sorted.map((c) => (
                <li key={c.code} className={`rounded-[28px] bg-white p-5 ring-1 ring-black/5 ${c.status === "ativo" || c.status === "agendado" ? "" : "opacity-70"}`}>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="break-all font-display text-[1.2rem] font-bold leading-tight tracking-[0.01em] text-[#111827]">
                      {c.code}
                    </span>
                    <span className={`shrink-0 rounded-full px-3 py-1 text-[13px] font-semibold ${LABELS[c.status].style}`}>{LABELS[c.status].text}</span>
                  </div>
                  <p className="mt-2 text-[15px] text-[#4B3B36]">{c.description}</p>
                  <p className="mt-1 text-[13px] text-[#4B3B36]">{validity(c)}</p>
                </li>
              ))}
            </ul>
          )}

          <section className="rounded-[28px] bg-white p-5 text-[15px] leading-relaxed text-[#4B3B36] ring-1 ring-black/5">
            <h2 className="text-base font-semibold text-[#111827]">Como funciona</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>Cada cupom dá 1 música grátis.</li>
              <li>Cada cupom vale uma vez por conta.</li>
              <li>Alguns cupons são só para a primeira música, outros só para quem já comprou uma.</li>
              <li>Digite o código na tela de pagamento, antes de pagar.</li>
              <li>Há um limite diário de músicas grátis e um total de usos por cupom.</li>
              <li>Se a música não for gerada, o cupom volta para você.</li>
            </ul>
          </section>
        </div>
      </div>
    </MobileFrame>
  )
}
