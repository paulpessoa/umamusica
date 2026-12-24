import React, { useEffect, useState } from "react"
import { ChevronRight, Trash2 } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { useAuth } from "../contexts/AuthContext"
import MobileFrame from "../components/MobileFrame"
import DeleteAccountModal from "../components/DeleteAccountModal"
import { focusRing } from "../components/landing/CtaLink"
import ScreenHeader from "../components/ScreenHeader"

export default function Menu() {
  const { user, logout, updateUser } = useAuth()
  const navigate = useNavigate()
  const [copied, setCopied] = useState(false)
  const [orders, setOrders] = useState<any[]>([])
  const [referredUsers, setReferredUsers] = useState<any[]>([])
  const [deleteOpen, setDeleteOpen] = useState(false)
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
        if (data.referredUsers) setReferredUsers(data.referredUsers)
      })
      .catch((err) => console.error("Erro ao carregar perfil:", err))
  }, [user, navigate])

  if (!user) return null

  const refLink = `${window.location.origin}/convite/${user.referral_code}`

  const copyRefLink = () => {
    navigator.clipboard.writeText(refLink)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleDeleteAccount = () => {
    setDeleteOpen(true)
  }

  const handleConfirmDelete = async (
    reason: string,
    details: string,
    email: string
  ) => {
    if (!user) return
    setIsDeleting(true)
    try {
      // Registra o motivo reutilizando o endpoint/tabela de feedback
      try {
        await fetch(`${import.meta.env.VITE_API_URL || ""}/api/feedback`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${user.session_token}`
          },
          body: JSON.stringify({
            email: user.email,
            category: "account_deletion",
            reasonCategory: reason,
            reasonDetails: details
          })
        })
      } catch (e) {
        console.error("Falha ao registrar motivo (não bloqueia):", e)
      }

      const res = await fetch(
        `${import.meta.env.VITE_API_URL || ""}/api/users/me/delete`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${user.session_token}`
          },
          body: JSON.stringify({ email })
        }
      )
      if (res.ok) {
        setDeleteOpen(false)
        logout()
      } else {
        throw new Error("Erro ao solicitar a exclusão de conta.")
      }
    } catch (err: any) {
      setIsDeleting(false)
      throw new Error(err.message || "Erro ao conectar com o servidor.")
    }
  }

  // const handleSaveName = async () => {
  //   if (!user) return
  //   setIsSavingName(true)
  //   setNameSaved(false)
  //   try {
  //     const res = await fetch(
  //       `${import.meta.env.VITE_API_URL || ""}/api/users/me/update`,
  //       {
  //         method: "POST",
  //         headers: {
  //           "Content-Type": "application/json",
  //           Authorization: `Bearer ${user.session_token}`
  //         },
  //         body: JSON.stringify({ name: nameInput })
  //       }
  //     )
  //     if (res.ok) {
  //       const data = await res.json()
  //       if (data.user) updateUser(data.user)
  //       setNameSaved(true)
  //       setTimeout(() => setNameSaved(false), 2000)
  //     }
  //   } catch (err) {
  //     console.error("Erro ao salvar nome:", err)
  //   } finally {
  //     setIsSavingName(false)
  //   }
  // }

  const completedOrders = orders.filter((o) => o.status !== "pending_payment")
  const pendingOrders = orders.filter((o) => o.status === "pending_payment")

  const links = [
    ["/minhas-musicas", "Minhas Músicas", "Ver histórico e músicas pendentes"],
    ["/cupons", "Cupons", "Cupons ativos e regras"],
    ["/faq", "Perguntas Frequentes (FAQ)", "Dúvidas comuns sobre o 1Música"],
    ["/historico-chats", "Histórico de Chats", "Veja as conversas das suas músicas"],
    ["/historico-compras", "Histórico de Compras", "Pix, cupons e pagamentos"]
  ]

  return (
    <MobileFrame>
      <div className="flex h-full flex-col overflow-y-auto bg-[#FBF1EA]">
        <ScreenHeader title="Menu" onBack={() => navigate(-1)} />

        <div className="space-y-4 px-5 pb-8 pt-2">
          <button
            onClick={() => navigate("/chat")}
            className={`flex min-h-14 w-full cursor-pointer items-center justify-center rounded-full bg-[#FF5A5F] px-6 text-base font-semibold text-white transition-colors hover:bg-[#e94b50] ${focusRing}`}
          >
            Criar Nova Música
          </button>

          {/* Programa de Indicação */}
          <button
            onClick={() => navigate("/amigos")}
            className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-[28px] bg-white p-5 text-left ring-1 ring-black/5 transition-colors hover:bg-[#FFF4F2] ${focusRing}`}
          >
            <span>
              <span className="block font-display text-[1.6rem] font-bold leading-none tracking-[-0.04em] text-[#111827]">
                <span className="text-[#FF5A5F]">{user.free_songs_balance || 0}</span> músicas grátis
              </span>
              <span className="mt-2 block text-sm text-[#4B3B36]">
                {referredUsers.length} amigo(s). Ver lista e compartilhar link
              </span>
            </span>
            <ChevronRight className="h-5 w-5 shrink-0 text-[#4B3B36]" aria-hidden="true" />
          </button>

          <nav className="divide-y divide-black/5 overflow-hidden rounded-[28px] bg-white ring-1 ring-black/5">
            {links.map(([to, label, hint]) => (
              <button
                key={to}
                onClick={() => navigate(to)}
                className={`flex w-full cursor-pointer items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-[#FFF4F2] ${focusRing} focus-visible:ring-inset focus-visible:ring-offset-0`}
              >
                <span>
                  <span className="block text-base font-semibold text-[#111827]">{label}</span>
                  <span className="mt-0.5 block text-[13px] text-[#4B3B36]">{hint}</span>
                </span>
                <ChevronRight className="h-5 w-5 shrink-0 text-[#4B3B36]" aria-hidden="true" />
              </button>
            ))}
          </nav>

          <div className="pt-2 text-center">
            <p className="text-[13px] text-[#4B3B36]">usuário conectado</p>
            <p data-clarity-mask="true" className="truncate text-sm font-semibold text-[#111827]">{user.email}</p>
            <button
              onClick={handleDeleteAccount}
              className={`mt-3 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-5 text-sm font-semibold text-rose-700 transition-colors hover:bg-white ${focusRing}`}
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Excluir minha conta
            </button>
          </div>
        </div>
      </div>

      <DeleteAccountModal
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
        userEmail={user.email}
        isLoading={isDeleting}
      />
    </MobileFrame>
  )
}
