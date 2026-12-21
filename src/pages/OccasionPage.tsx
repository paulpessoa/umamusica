import React from "react"
import { ChevronRight } from "lucide-react"
import { Navigate, useNavigate } from "react-router-dom"
import MobileFrame from "../components/MobileFrame"
import { useAuth } from "../contexts/AuthContext"
import { usePlayer } from "../contexts/PlayerContext"
import { motion } from "motion/react"
import ExampleCard from "../components/ExampleCard"
import OccasionAside from "../components/OccasionAside"
import { exampleSongs } from "../data/examples"
import { occasions } from "../data/occasions"
import { usePageMeta } from "../lib/usePageMeta"

const steps = [
  { t: "Conte a história", d: "Responda perguntas fáceis no chat, por texto ou por voz." },
  { t: "Revise a letra", d: "Veja a letra pronta e ajuste o que quiser antes de pagar." },
  { t: "Receba a música", d: "Pague R$ 1,00 via Pix, ou use uma música grátis, e receba por e-mail." },
]

const focus =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A5F] focus-visible:ring-offset-2"

export default function OccasionPage({ occasionKey }: { occasionKey: string }) {
  const occasion = occasions[occasionKey]
  const navigate = useNavigate()
  const { user } = useAuth()
  const { currentTrack } = usePlayer()

  usePageMeta({
    title: occasion?.title ?? "",
    description: occasion?.description ?? "",
    path: occasion?.path ?? "/",
  })

  if (!occasion) return <Navigate to="/" replace />

  const handleStart = () => navigate(user ? "/chat" : "/login")
  const example = exampleSongs.find((e) => e.id === occasion.exampleId)

  return (
    <MobileFrame aside={<OccasionAside occasion={occasion} />}>
      <div className="flex-1 flex flex-col min-h-0 bg-white">
        <div className="flex-1 overflow-y-auto scrollbar-none">
          <header className="bg-[#FFF4F2] px-6 pt-6 pb-7">
            <img
              src={occasion.image.src}
              alt={occasion.image.alt}
              width={400}
              height={260}
              className="mx-auto mb-4 w-full max-w-[240px] h-auto lg:hidden"
            />
            <h1 className="text-[1.7rem] font-extrabold text-gray-950 leading-[1.15] tracking-tight text-balance">
              {occasion.h1}
            </h1>
            <p className="mt-3 text-sm text-gray-700 leading-relaxed max-w-prose">{occasion.intro}</p>
          </header>

          <div className="px-6 py-8 space-y-10">
            {example && (
              <section aria-labelledby="ouvir" className="space-y-3">
                <h2 id="ouvir" className="text-base font-bold text-gray-900">
                  {occasion.exampleHeading ?? "Ouça um exemplo"}
                </h2>
                <ExampleCard song={example} />
              </section>
            )}

            <section aria-labelledby="perguntas" className="space-y-3">
              <h2 id="perguntas" className="text-base font-bold text-gray-900">
                {occasion.questionsTitle}
              </h2>
              <ul className="space-y-2">
                {occasion.questions.map((q, i) => (
                  <motion.li
                    key={q}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.2 + i * 0.12 }}
                    className="max-w-[92%] bg-gray-100 text-gray-800 text-sm leading-snug rounded-2xl rounded-bl-md px-4 py-2.5"
                  >
                    {q}
                  </motion.li>
                ))}
              </ul>
              <p className="text-xs text-gray-500">
                São exemplos. As perguntas mudam conforme as suas respostas.
              </p>
            </section>

            <section aria-labelledby="como" className="space-y-4">
              <h2 id="como" className="text-base font-bold text-gray-900">
                Como funciona
              </h2>
              <ol className="relative space-y-5 border-l-2 border-[#FFD0D0] ml-3">
                {steps.map((s, i) => (
                  <li key={s.t} className="pl-6 relative">
                    <span
                      aria-hidden="true"
                      className="absolute -left-[13px] top-0 w-6 h-6 rounded-full bg-[#FF5A5F] text-white text-xs font-bold flex items-center justify-center"
                    >
                      {i + 1}
                    </span>
                    <p className="text-sm font-bold text-gray-900">{s.t}</p>
                    <p className="text-sm text-gray-600 leading-relaxed">{s.d}</p>
                  </li>
                ))}
              </ol>
            </section>

            <section aria-labelledby="faq" className="space-y-1">
              <h2 id="faq" className="text-base font-bold text-gray-900 mb-2">
                Perguntas frequentes
              </h2>
              <div className="divide-y divide-gray-100 border-y border-gray-100">
                {occasion.faq.map((f) => (
                  <details key={f.q} className="group py-3">
                    <summary
                      className={`flex items-center justify-between gap-3 cursor-pointer list-none text-sm font-semibold text-gray-800 rounded ${focus}`}
                    >
                      {f.q}
                      <ChevronRight className="w-4 h-4 shrink-0 text-gray-400 transition-transform group-open:rotate-90" />
                    </summary>
                    <p className="mt-2 text-sm text-gray-600 leading-relaxed">{f.a}</p>
                  </details>
                ))}
              </div>
            </section>

          </div>
        </div>

        <div
          className={`shrink-0 sticky z-20 px-6 pt-3 pb-4 border-t border-gray-100 bg-white flex flex-col items-center gap-2 ${
            currentTrack ? "bottom-[68px]" : "bottom-0"
          }`}
        >
          <p className="text-xs text-gray-600">Você revisa a letra antes de pagar.</p>
          <button
            onClick={handleStart}
            className={`w-full max-w-xs bg-[#FF5A5F] hover:bg-[#e04f53] text-white font-bold py-4 px-4 rounded-2xl shadow-lg shadow-[#FF5A5F]/15 flex items-center justify-center gap-2 text-sm tracking-wide transition-colors cursor-pointer ${focus}`}
          >
            {user ? "Continuar criação" : "Criar música por R$ 1,00"}
            <ChevronRight className="w-5 h-5" />
          </button>
          <p className="text-[10px] text-gray-500">
            <a href="/faq" className="underline">Perguntas frequentes</a> ·{" "}
            <a href="/termos" className="underline">Termos</a> ·{" "}
            <a href="/privacidade" className="underline">Privacidade</a>
          </p>
        </div>
      </div>
    </MobileFrame>
  )
}
