import React, { useCallback, useEffect, useState } from "react"
import { ArrowLeft, Ticket } from "lucide-react"
import { useNavigate } from "react-router-dom"
import MobileFrame from "../components/MobileFrame"
import { apiFetch } from "../lib/api"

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
      <div className="flex flex-col h-full bg-white overflow-y-auto">
        <div className="flex items-center p-4 border-b border-gray-100 bg-white sticky top-0 z-10">
          <button onClick={() => navigate(-1)} aria-label="Voltar" className="p-2 -ml-2 rounded-full hover:bg-gray-50 cursor-pointer">
            <ArrowLeft className="w-5 h-5 text-gray-700" />
          </button>
          <h1 className="text-lg font-bold text-gray-900 ml-2">Cupons</h1>
        </div>

        <div className="p-6 space-y-5">
          <section className="text-sm text-gray-600 leading-relaxed space-y-2">
            <h2 className="font-bold text-gray-900">Como funciona</h2>
            <ul className="list-disc pl-5 space-y-1">
              <li>Cada cupom dá 1 música grátis.</li>
              <li>Cada cupom vale uma vez por conta.</li>
              <li>Alguns cupons são só para a primeira música, outros só para quem já comprou uma.</li>
              <li>Digite o código na tela de pagamento, antes de pagar.</li>
              <li>Há um limite diário de músicas grátis e um total de usos por cupom.</li>
              <li>Se a música não for gerada, o cupom volta para você.</li>
            </ul>
          </section>

          {failed ? (
            <div role="alert" className="text-center space-y-3">
              <p className="text-sm text-gray-600">Não foi possível carregar os cupons.</p>
              <button onClick={load} className="rounded-full bg-[#FF5A5F] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer">
                Tentar de novo
              </button>
            </div>
          ) : coupons === null ? (
            <p role="status" className="text-center text-sm text-gray-500">Carregando cupons...</p>
          ) : sorted.length === 0 ? (
            <p className="text-center text-sm text-gray-500">Nenhum cupom no momento.</p>
          ) : (
            <ul className="space-y-3">
              {sorted.map((c) => (
                <li key={c.code} className={`rounded-2xl border border-gray-100 p-4 shadow-sm ${c.status === "ativo" || c.status === "agendado" ? "" : "opacity-70"}`}>
                  <div className="flex items-center justify-between gap-3">
                    <span className="flex items-center gap-2 font-mono text-base font-bold text-gray-900">
                      <Ticket className="w-4 h-4 text-[#FF5A5F]" aria-hidden="true" />
                      {c.code}
                    </span>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${LABELS[c.status].style}`}>{LABELS[c.status].text}</span>
                  </div>
                  <p className="mt-2 text-sm text-gray-600">{c.description}</p>
                  <p className="mt-1 text-xs text-gray-500">{validity(c)}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </MobileFrame>
  )
}
