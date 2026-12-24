import React, { useEffect, useState } from "react"
import { ChevronRight, Trash2 } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import MobileFrame from "../components/MobileFrame"
import DeleteMusicModal from "../components/DeleteMusicModal"
import { focusRing } from "../components/landing/CtaLink"
import ScreenHeader from "../components/ScreenHeader"

export default function ChatHistory() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [orders, setOrders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [deleteOrderId, setDeleteOrderId] = useState<string | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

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
        const withChat = (data.orders || [])
          .filter((o: any) => o.chat_transcript && o.chat_transcript.length > 0)
          .sort(
            (a: any, b: any) =>
              new Date(b.created_at).getTime() -
              new Date(a.created_at).getTime()
          )
        setOrders(withChat)
      })
      .catch((err) =>
        console.error("Erro ao carregar histórico de chats:", err)
      )
      .finally(() => setLoading(false))
  }, [user, navigate])

  if (!user) return null

  const handleDeleteChat = async (
    reasonCategory: string,
    reasonDetails: string
  ) => {
    if (!deleteOrderId || !user) return
    setIsDeleting(true)
    try {
      const res = await fetch(
        `${import.meta.env.VITE_API_URL || ""}/api/orders/${deleteOrderId}/chat`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${user.session_token}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ reasonCategory, reasonDetails })
        }
      )
      if (!res.ok) throw new Error("Erro ao excluir chat")
      setOrders((prev) => prev.filter((o) => o.id !== deleteOrderId))
      setDeleteOrderId(null)
    } catch (e) {
      alert("Erro ao excluir o chat. Tente novamente.")
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <MobileFrame>
      <div className="flex h-full flex-col overflow-y-auto bg-[#FBF1EA]">
        <ScreenHeader title="Histórico de Chats" onBack={() => navigate("/menu")} />

        <div className="space-y-3 px-5 pb-8 pt-2">
          {loading ? (
            <p role="status" className="py-8 text-center text-base text-[#4B3B36]">
              Carregando...
            </p>
          ) : orders.length === 0 ? (
            <div className="rounded-[28px] bg-white px-6 py-8 text-center ring-1 ring-black/5">
              <p className="font-display text-[1.5rem] font-bold leading-tight tracking-[-0.04em] text-[#111827]">
                Nenhuma conversa ainda
              </p>
              <p className="mt-2 text-base text-[#4B3B36]">As entrevistas das suas músicas aparecerão aqui.</p>
            </div>
          ) : (
            orders.map((order) => {
              const title = order.song_metadata?.title || "Música Personalizada"
              return (
                <div
                  key={order.id}
                  className="flex items-center gap-2 rounded-[28px] bg-white py-2 pl-2 pr-3 ring-1 ring-black/5 transition-shadow hover:shadow-md"
                >
                  <button
                    data-clarity-mask="true"
                    onClick={() =>
                      navigate("/chat", {
                        state: { initialMessages: order.chat_transcript }
                      })
                    }
                    className={`flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 rounded-[22px] py-2 pl-3 pr-1 text-left ${focusRing}`}
                  >
                    <span className="min-w-0">
                      <span className="line-clamp-2 font-display text-[1.1rem] font-bold leading-tight tracking-[-0.02em] text-[#111827]">
                        {title}
                      </span>
                      <span className="mt-0.5 block text-[13px] text-[#4B3B36]">
                        {new Date(order.created_at).toLocaleDateString("pt-BR")} ·{" "}
                        {order.chat_transcript.length} mensagens
                      </span>
                    </span>
                    <ChevronRight className="h-5 w-5 shrink-0 text-[#4B3B36]" aria-hidden="true" />
                  </button>
                  <button
                    onClick={() => setDeleteOrderId(order.id)}
                    disabled={isDeleting}
                    className={`flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#4B3B36] transition-colors hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50 ${focusRing}`}
                    title="Excluir chat"
                    aria-label="Excluir chat"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              )
            })
          )}
        </div>
      </div>

      <DeleteMusicModal
        isOpen={!!deleteOrderId}
        onClose={() => setDeleteOrderId(null)}
        onConfirm={handleDeleteChat}
        songTitle={
          orders.find((o) => o.id === deleteOrderId)?.song_metadata?.title ||
          "Chat"
        }
        isLoading={isDeleting}
      />
    </MobileFrame>
  )
}
