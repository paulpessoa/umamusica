import React, { lazy, Suspense, useEffect, useState } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { Gift } from "lucide-react"
import MobileFrame from "../components/MobileFrame"
import AnimatedLogo from "../components/AnimatedLogo"
import { occasions } from "../data/occasions"

const OccasionPage = lazy(() => import("./OccasionPage"))

/** Lido pelo Login: assim o convite vale mesmo se a pessoa navegar antes de criar a conta. */
const REFERRAL_KEY = "umamusica_ref"

const RULE =
  "Você chegou por convite: quando a sua primeira música paga ficar pronta, você e seu amigo ganham 1 música grátis cada. Vale para até 3 convidados dele por mês."

export default function Invite() {
  const { code } = useParams()
  const navigate = useNavigate()
  const [inviter, setInviter] = useState<string | null>(null)
  const [invalid, setInvalid] = useState(false)

  useEffect(() => {
    if (!code) return setInvalid(true)
    localStorage.setItem(REFERRAL_KEY, code)
    // A página não espera a API (que pode estar acordando): o e-mail entra quando chegar.
    fetch(`${import.meta.env.VITE_API_URL || ""}/api/invite/${code}`)
      .then(async (res) => {
        if (res.status === 404) {
          localStorage.removeItem(REFERRAL_KEY)
          setInvalid(true)
        } else if (res.ok) {
          setInviter((await res.json()).email ?? null)
        }
      })
      .catch(() => {})
  }, [code])

  if (invalid) {
    return (
      <MobileFrame>
        <div className="flex-1 bg-white flex flex-col items-center justify-center p-6 text-center">
          <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mb-6">
            <Gift className="w-10 h-10 text-red-300" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-3">Convite Inválido</h1>
          <p className="text-gray-500 mb-8 max-w-sm">
            Parece que este link de indicação não existe mais ou está incorreto.
          </p>
          <button
            onClick={() => navigate("/")}
            className="w-full max-w-xs bg-gray-900 hover:bg-gray-800 text-white font-bold py-4 px-6 rounded-2xl transition-all cursor-pointer"
          >
            Ir para a Página Inicial
          </button>
        </div>
      </MobileFrame>
    )
  }

  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center">
          <AnimatedLogo />
        </div>
      }
    >
      <OccasionPage
        occasionKey="amizade"
        priceNote={RULE}
        override={{
          path: `/convite/${code}`,
          title: "Você ganhou um convite | 1Música",
          h1: "Um amigo te convidou para o 1Música",
          tagline: `${inviter ?? "Seu amigo"} chamou você. Na sua primeira música paga, vocês dois ganham mais 1.`,
          faq: [
            {
              q: "O que ganho com o convite?",
              a: "Crie a conta a partir desta página. Quando a sua primeira música paga com Pix ficar pronta, você e quem convidou ganham 1 música grátis cada. Vale só para conta nova.",
            },
            ...occasions.amizade.faq,
          ],
        }}
      />
    </Suspense>
  )
}
