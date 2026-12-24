import { formatBRL, priceAt } from "../types"
import React, { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import MobileFrame from "../components/MobileFrame"
import { focusRing } from "../components/landing/CtaLink"
import ScreenHeader from "../components/ScreenHeader"
import { trackUx } from "../lib/analytics"

function paymentMethodLabel(paymentId: string | undefined, createdAt?: string): {
  label: string
  value: string
} {
  const price = formatBRL(priceAt(createdAt))
  if (!paymentId) return { label: "Outro", value: price }
  if (paymentId.startsWith("coupon_"))
    return { label: "Cupom de Presente", value: "Grátis" }
  if (paymentId.startsWith("bonus_balance_"))
    return { label: "Saldo Grátis", value: "Grátis" }
  if (paymentId.startsWith("pending_mp_"))
    return { label: "Pix (pendente)", value: price }
  if (paymentId.startsWith("pay_"))
    return { label: "Teste (aprovado)", value: price }
  if (paymentId.startsWith("mock") || paymentId.startsWith("simulated"))
    return { label: "Ambiente de Teste", value: price }
  if (/^\d+$/.test(paymentId))
    return { label: "Pix (Mercado Pago)", value: price }
  return { label: "Outro", value: price }
}

function statusLabel(status: string): { text: string; tone: string } {
  switch (status) {
    case "completed":
      return { text: "Concluída", tone: "text-emerald-800 bg-emerald-50" }
    case "paid":
      return { text: "Paga", tone: "text-emerald-800 bg-emerald-50" }
    case "processing":
      return { text: "Processando", tone: "text-amber-800 bg-amber-50" }
    case "pending_payment":
      return {
        text: "Aguardando Pagamento",
        tone: "text-amber-800 bg-amber-50"
      }
    case "failed_safety":
      return { text: "Ajustar Letra", tone: "text-orange-800 bg-orange-50" }
    case "lyrics_review":
      return { text: "Revisar Letra", tone: "text-amber-800 bg-amber-50" }
    case "refunded":
    case "estornado":
      return { text: "Estornada", tone: "text-gray-700 bg-gray-100" }
    case "failed":
      return { text: "Falhou", tone: "text-rose-700 bg-rose-50" }
    default:
      return { text: status, tone: "text-gray-700 bg-gray-100" }
  }
}

function statusAction(
  status: string | undefined,
  navigate: any
) {
  if (status === "pending_payment") {
    return {
      label: "Pagar Agora",
      tone: "bg-[#FF5A5F] hover:bg-[#e94b50] text-white",
      action: (orderId: string) =>
        navigate(`/checkout/${orderId}`, { state: { from: "purchase-history" } })
    }
  }
  if (status === "completed" || status === "paid") {
    return {
      label: "Abrir Música",
      tone: "bg-[#111827] hover:bg-black text-white",
      action: (orderId: string) =>
        navigate(`/musica/${orderId}`, { state: { from: "purchase-history" } })
    }
  }
  if (status === "refunded" || status === "estornado") {
    return {
      label: "Estornado",
      tone: "bg-gray-100 text-gray-500 cursor-default",
      action: () => {}
    }
  }
  return {
    label: "Ver Música",
    tone: "bg-white hover:bg-[#FFF4F2] text-[#111827] ring-1 ring-black/10",
    action: (orderId: string) =>
      navigate(`/musica/${orderId}`, { state: { from: "purchase-history" } })
  }
}

export default function PurchaseHistory() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [orders, setOrders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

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
        const list = (data.orders || [])
          .filter((o: any) => o.status !== "chatting")
          .sort(
            (a: any, b: any) =>
              new Date(b.created_at).getTime() -
              new Date(a.created_at).getTime()
          )
        setOrders(list)
      })
      .catch((err) =>
        console.error("Erro ao carregar histórico de compras:", err)
      )
      .finally(() => setLoading(false))
  }, [user, navigate])

  if (!user) return null

  return (
    <MobileFrame>
      <div className="flex h-full flex-col overflow-y-auto bg-[#FBF1EA]">
        <ScreenHeader title="Histórico de Compras" onBack={() => navigate("/menu")} />

        <div className="space-y-3 px-5 pb-8 pt-2">
          {loading ? (
            <p role="status" className="py-8 text-center text-base text-[#4B3B36]">
              Carregando...
            </p>
          ) : orders.length === 0 ? (
            <div className="rounded-[28px] bg-white px-6 py-8 text-center ring-1 ring-black/5">
              <p className="font-display text-[1.5rem] font-bold leading-tight tracking-[-0.04em] text-[#111827]">
                Nenhuma compra ainda
              </p>
              <p className="mt-2 text-base text-[#4B3B36]">Seus pagamentos (Pix, cupons) aparecerão aqui.</p>
            </div>
          ) : (
            orders.map((order) => {
              const method = paymentMethodLabel(order.payment_id, order.created_at)
              const status = statusLabel(order.status)
              const title = order.song_metadata?.title || "Música Personalizada"
              const action = statusAction(order.status, navigate)
              return (
                <div key={order.id} className="rounded-[28px] bg-white p-5 ring-1 ring-black/5">
                  <p data-clarity-mask="true" className="font-display text-[1.15rem] font-bold leading-tight tracking-[-0.02em] text-[#111827]">
                    {title}
                  </p>
                  <p className="mt-1 text-sm text-[#4B3B36]">
                    {method.label} · {method.value} ·{" "}
                    {new Date(order.created_at).toLocaleDateString("pt-BR")}
                  </p>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <span className={`rounded-full px-3 py-1 text-[13px] font-semibold ${status.tone}`}>
                      {status.text}
                    </span>
                    <button
                      onClick={() => {
                        if (order.status === "pending_payment") trackUx("pagamento_retomado")
                        action.action(order.id)
                      }}
                      disabled={action.label === "Estornado"}
                      className={`ml-auto min-h-11 cursor-pointer rounded-full px-5 text-[15px] font-semibold transition-colors disabled:cursor-default disabled:opacity-50 ${focusRing} ${action.tone}`}
                    >
                      {action.label}
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>
    </MobileFrame>
  )
}
