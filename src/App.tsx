import React, { Suspense, lazy, useEffect } from "react"
import {
  Routes,
  Route,
  useNavigate,
  useParams,
  useLocation,
  Navigate
} from "react-router-dom"
import { AuthProvider, useAuth } from "./contexts/AuthContext"
import { ChatMessage } from "./types"
import MobileFrame from "./components/MobileFrame"
import ChatSection from "./components/ChatSection"
import CheckoutSection from "./components/CheckoutSection"
import SuccessSection from "./components/SuccessSection"
import BackendWakeup from "./components/BackendWakeup"

// Pages
import Login from "./pages/Login"
import Menu from "./pages/Menu"
import MySongs from "./pages/MySongs"
import Coupons from "./pages/Coupons"
import FAQ from "./pages/FAQ"
import NotFound from "./pages/NotFound"
import Invite from "./pages/Invite"
import CookieBanner from "./components/CookieBanner"
import Terms from "./pages/Terms"
// Landings por ocasião carregam sob demanda: o GSAP fica fora do resto do app.
import { occasions } from "./data/occasions"
const OccasionPage = lazy(() => import("./pages/OccasionPage"))
// A Home usa os mesmos componentes das landings, então também vem sob demanda.
const Home = lazy(() => import("./pages/Home"))
import Privacy from "./pages/Privacy"
import ChatHistory from "./pages/ChatHistory"
import PurchaseHistory from "./pages/PurchaseHistory"
import AdminCosts from "./pages/AdminCosts"
import Friends from "./pages/Friends"
import MiniPlayer from "./components/MiniPlayer"
import RouteLoader from "./components/RouteLoader"
import { LogoScreen } from "./components/AnimatedLogo"
import { PlayerProvider } from "./contexts/PlayerContext"
import { saveReferralFromUrl } from "./lib/referral"
import { trackUx } from "./lib/analytics"

function ChatRoute() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  // Protect route (RequireAuth handles redirect, this is just for TS)
  if (!user) {
    return null
  }

  const handleFinishChat = async (chatTranscript: any, sessionId: string | null) => {
    try {
      const response = await fetch(
        `${import.meta.env.VITE_API_URL || ""}/api/checkout`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${user.session_token}`
          },
          body: JSON.stringify({
            email: user.email,
            sessionId,
            messages: chatTranscript
          })
        }
      )
      if (response.ok) {
        const data = await response.json()
        if (data.status === "paid") trackUx("musica_gratis_usada", data.orderId)
        navigate(`/checkout/${data.orderId}`, {
          state: {
            paymentQr: data.paymentQr,
            paymentCopiaCola: data.paymentCopiaCola,
            paymentId: data.paymentId
          }
        })
      } else {
        const data = await response.json().catch(() => ({}))
        trackUx("pedido_falhou")
        alert(data.error || "Erro ao ir para o pagamento.")
      }
    } catch (e) {
      console.error(e)
      trackUx("pedido_falhou")
      alert("Erro ao ir para o pagamento.")
    }
  }

  const initialMessages = location.state?.initialMessages as
    | ChatMessage[]
    | undefined

  return (
    <MobileFrame>
      <ChatSection
        email={user.email}
        name={user.name}
        onFinishChat={handleFinishChat}
        initialMessages={initialMessages}
      />
    </MobileFrame>
  )
}

function CheckoutRoute() {
  const { id } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const state = location.state || {}
  // If no state, we should fetch it or just error out for MVP
  const paymentQr = state?.paymentQr || ""
  const paymentCopiaCola = state?.paymentCopiaCola || ""

  if (!id) return null

  return (
    <MobileFrame>
      <CheckoutSection
        orderId={id}
        paymentQr={paymentQr}
        paymentCopiaCola={paymentCopiaCola}
        onPaymentConfirmed={() => navigate(`/musica/${id}`)}
      />
    </MobileFrame>
  )
}

function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  if (!user) {
    return <Navigate to="/login" replace />
  }
  return <>{children}</>
}

function SuccessRoute() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { search } = useLocation()

  // O link do WhatsApp chega aqui com ?ref=CODIGO; só interessa para quem ainda não tem conta.
  useEffect(() => {
    if (!user) saveReferralFromUrl(search)
  }, [search, user])

  if (!id) return null

  return (
    <SuccessSection
      orderId={id}
      isSharedView={!user}
      onRestart={() => navigate("/")}
    />
  )
}

export default function App() {
  return (
    <BackendWakeup>
      <AuthProvider>
        <PlayerProvider>
          <Routes>
            <Route path="/" element={<Suspense fallback={<LogoScreen />}><Home /></Suspense>} />
            <Route path="/login" element={<Login />} />
            <Route path="/menu" element={<Menu />} />
            <Route path="/minhas-musicas" element={<RequireAuth><MySongs /></RequireAuth>} />
            <Route path="/historico-chats" element={<RequireAuth><ChatHistory /></RequireAuth>} />
            <Route path="/chats" element={<RequireAuth><ChatHistory /></RequireAuth>} />
            <Route path="/historico-compras" element={<RequireAuth><PurchaseHistory /></RequireAuth>} />
            <Route path="/amigos" element={<RequireAuth><Friends /></RequireAuth>} />
            <Route path="/indicacoes" element={<RequireAuth><Friends /></RequireAuth>} />
            <Route path="/admin/custos" element={<AdminCosts />} />
            <Route path="/faq" element={<FAQ />} />
            <Route path="/cupons" element={<Coupons />} />
            <Route path="/chat" element={<RequireAuth><ChatRoute /></RequireAuth>} />
            <Route path="/checkout/:id" element={<CheckoutRoute />} />
            <Route path="/musica/:id" element={<SuccessRoute />} />
            <Route path="/convite/:code" element={<Invite />} />
            {Object.entries(occasions).map(([key, o]) => (
              <Route key={key} path={o.path} element={<Suspense fallback={<LogoScreen />}><OccasionPage occasionKey={key} /></Suspense>} />
            ))}
            <Route path="/termos" element={<Terms />} />
            <Route path="/privacidade" element={<Privacy />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          <MiniPlayer />
          <CookieBanner />
          <RouteLoader />
        </PlayerProvider>
      </AuthProvider>
    </BackendWakeup>
  )
}
