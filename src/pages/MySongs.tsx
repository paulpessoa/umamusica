import { formatBRL, priceAt } from "../types"
import React, { useEffect, useState } from "react"
import { Play, Pause, Trash2 } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import { usePlayer } from "../contexts/PlayerContext"
import MobileFrame from "../components/MobileFrame"
import DeleteMusicModal from "../components/DeleteMusicModal"
import VinylDisc from "../components/VinylDisc"
import { focusRing } from "../components/landing/CtaLink"
import ScreenHeader from "../components/ScreenHeader"
import { trackUx } from "../lib/analytics"

export default function MySongs() {
  const { user } = useAuth()
  const player = usePlayer()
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
        headers: {
          Authorization: `Bearer ${user.session_token}`
        }
      }
    )
      .then((res) => res.json())
      .then((data) => {
        if (data.orders) setOrders(data.orders)
      })
      .catch((err) => console.error("Erro ao carregar músicas:", err))
      .finally(() => setLoading(false))
  }, [user, navigate])

  if (!user) return null

  const playOrder = (order: any) => {
    const isCurrent =
      player.currentTrack?.orderId === order.id && player.isPlaying
    if (isCurrent) {
      player.togglePlay()
      return
    }
    player.playTrack({
      orderId: order.id,
      title: order.song_metadata?.title || "Música Personalizada",
      artistName: order.song_metadata?.artistName || "1Música",
      src: `${import.meta.env.VITE_API_URL || ""}/api/orders/${order.id}/download`,
      metadata: order.song_metadata
    })
  }

  const completedOrders = orders.filter((o) => o.status !== "pending_payment")
  const pendingOrders = orders.filter((o) => o.status === "pending_payment")

  const handleDeleteMusic = async (
    reasonCategory: string,
    reasonDetails: string
  ) => {
    if (!deleteOrderId || !user) return
    setIsDeleting(true)
    try {
      const res = await fetch(
        `${import.meta.env.VITE_API_URL || ""}/api/orders/${deleteOrderId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${user.session_token}`,
            "Content-Type": "application/json"
          },
          body: JSON.stringify({ reasonCategory, reasonDetails })
        }
      )
      if (!res.ok) throw new Error("Erro ao deletar música")
      setOrders((prev) => prev.filter((o) => o.id !== deleteOrderId))
      setDeleteOrderId(null)
    } catch (e) {
      alert("Erro ao deletar a música. Tente novamente.")
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <MobileFrame>
      <div className="flex h-full flex-col overflow-y-auto bg-[#FBF1EA]">
        <ScreenHeader title="Minhas Músicas" onBack={() => navigate("/menu")} />

        <div className="px-5 pb-8 pt-2">
          {loading ? (
            <p role="status" className="py-8 text-center text-base text-[#4B3B36]">
              Carregando músicas...
            </p>
          ) : orders.length === 0 ? (
            <div className="flex flex-col items-center rounded-[28px] bg-white px-6 py-8 text-center ring-1 ring-black/5">
              <VinylDisc spinning={false} named className="h-32 w-32" />
              <p className="mt-5 font-display text-[1.5rem] font-bold leading-tight tracking-[-0.04em] text-[#111827]">
                Nenhuma música criada
              </p>
              <p className="mt-2 text-base text-[#4B3B36]">
                Sua história pode virar uma canção em minutos!
              </p>
              <button
                onClick={() => navigate("/chat")}
                className={`mt-5 min-h-12 w-full cursor-pointer rounded-full bg-[#FF5A5F] px-6 text-base font-semibold text-white transition-colors hover:bg-[#e94b50] ${focusRing}`}
              >
                Começar a Criar
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Aguardando Pagamento */}
              {pendingOrders.map((order) => (
                <div key={order.id} className="rounded-[28px] bg-white p-5 ring-1 ring-amber-300">
                  <p className="text-base font-semibold text-[#111827]">Aguardando Pagamento</p>
                  <p className="mt-0.5 text-[13px] text-[#4B3B36]">
                    Pedido de {new Date(order.created_at).toLocaleDateString("pt-BR")}
                  </p>
                  <button
                    onClick={() => {
                      trackUx("pagamento_retomado")
                      navigate(`/checkout/${order.id}`, {
                        state: { from: "my-songs" }
                      })
                    }}
                    className={`mt-3 min-h-12 w-full cursor-pointer rounded-full bg-[#FF5A5F] px-6 text-base font-semibold text-white transition-colors hover:bg-[#e94b50] ${focusRing}`}
                  >
                    Retomar Pagamento, {formatBRL(priceAt())}
                  </button>
                </div>
              ))}

              {/* Finalizadas / Em Andamento */}
              {completedOrders.map((order) => {
                const playing = player.currentTrack?.orderId === order.id && player.isPlaying
                const open = () =>
                  navigate(`/musica/${order.id}`, {
                    state: { from: "my-songs" }
                  })
                return (
                  <div
                    key={order.id}
                    onClick={open}
                    data-clarity-mask="true"
                    className="flex cursor-pointer items-center gap-3 rounded-[28px] bg-white p-4 ring-1 ring-black/5 transition-shadow hover:shadow-md"
                  >
                    <VinylDisc spinning={playing} className="h-12 w-12 shrink-0" />
                    <div className="min-w-0 flex-1">
                      {/* o título é o link acessível pelo teclado; o cartão todo só amplia o clique */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          open()
                        }}
                        className={`line-clamp-2 cursor-pointer rounded-md text-left font-display text-[1.1rem] font-bold leading-tight tracking-[-0.02em] text-[#111827] ${focusRing}`}
                      >
                        {order.song_metadata?.title || "Música Personalizada"}
                      </button>
                      <p className="mt-0.5 text-[13px] text-[#4B3B36]">
                        {order.status === "completed"
                          ? "Música Pronta"
                          : order.status === "failed_safety"
                            ? "Ajustar Letra ⚠️"
                            : order.status === "lyrics_review"
                              ? "Revisar Letra"
                              : order.status === "failed"
                                ? "Falha na geração"
                                : "Processando..."}{" "}
                        · {new Date(order.created_at).toLocaleDateString("pt-BR")}
                      </p>
                    </div>
                    {order.status === "completed" && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          playOrder(order)
                        }}
                        className={`flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#FF5A5F] text-white transition-colors hover:bg-[#e94b50] ${focusRing}`}
                        title="Tocar"
                        aria-label={playing ? "Pausar" : "Tocar"}
                      >
                        {playing ? (
                          <Pause className="h-4 w-4 fill-current" />
                        ) : (
                          <Play className="ml-0.5 h-4 w-4 fill-current" />
                        )}
                      </button>
                    )}
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        setDeleteOrderId(order.id)
                      }}
                      disabled={isDeleting}
                      className={`-mx-1.5 flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#4B3B36] transition-colors hover:bg-rose-50 hover:text-rose-700 disabled:opacity-50 ${focusRing}`}
                      title="Deletar música"
                      aria-label="Deletar música"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>

      <DeleteMusicModal
        isOpen={!!deleteOrderId}
        onClose={() => setDeleteOrderId(null)}
        onConfirm={handleDeleteMusic}
        songTitle={
          orders.find((o) => o.id === deleteOrderId)?.song_metadata?.title ||
          "Música"
        }
        isLoading={isDeleting}
      />
    </MobileFrame>
  )
}
