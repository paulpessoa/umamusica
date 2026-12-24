import React, { lazy, Suspense, useEffect, useState } from "react"
import { useParams } from "react-router-dom"
import DeadEnd from "../components/DeadEnd"
import AnimatedLogo from "../components/AnimatedLogo"
import { occasions } from "../data/occasions"
import { REFERRAL_KEY } from "../lib/referral"

const OccasionPage = lazy(() => import("./OccasionPage"))

const RULE =
  "Você chegou por convite: quando a sua primeira música paga ficar pronta, você e seu amigo ganham 1 música grátis cada. Vale para até 3 convidados dele por mês."

export default function Invite() {
  const { code } = useParams()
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
      <DeadEnd
        title="Convite Inválido"
        text="Parece que este link de indicação não existe mais ou está incorreto."
        action="Ir para a Página Inicial"
      />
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
          maskTagline: true, // a frase traz o e-mail de quem convidou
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
