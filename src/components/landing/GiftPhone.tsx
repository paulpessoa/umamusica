import React, { useState } from "react"
import { Download, Mail, Pause, Play, Share2 } from "lucide-react"
import type { Occasion } from "../../data/occasions"

// Celular desenhado em CSS com a página da música, como ela chega por e-mail:
// capa, player, baixar, compartilhar e a letra.
function Phone({ occasion }: { occasion: Occasion }) {
  const [coverOk, setCoverOk] = useState(true)
  const [coverGone, setCoverGone] = useState(false)
  return (
    <div
      aria-hidden="true"
      className="relative w-[268px] shrink-0 rounded-[46px] bg-[#111827] p-[10px] shadow-[0_50px_90px_-30px_rgba(0,0,0,0.8)] ring-1 ring-white/15 lg:w-[296px]"
    >
      <div className="relative overflow-hidden rounded-[37px] bg-white">
        <div className="absolute left-1/2 top-2.5 z-10 h-[22px] w-[86px] -translate-x-1/2 rounded-full bg-[#111827]" />
        <div className="px-5 pb-6 pt-11">
          <div className="flex items-center justify-between text-[10px] font-semibold text-gray-400">
            <span>1Música</span>
            <span>{occasion.giftTag}</span>
          </div>

          <div className="relative mt-3 aspect-square overflow-hidden rounded-2xl bg-[#FFE4E4]">
            {coverGone ? (
            <img src="/favicon.svg" alt="" className="absolute left-1/2 top-1/2 w-[30%] -translate-x-1/2 -translate-y-1/2" />
          ) : (
            <img
              src={coverOk ? occasion.hero.src : occasion.hero.fallback}
              onError={() => (coverOk && occasion.hero.fallback ? setCoverOk(false) : setCoverGone(true))}
              alt=""
              className={`h-full w-full ${coverOk ? "object-cover object-[75%_55%] scale-[1.25]" : "object-contain p-3"}`}
            />
          )}
          </div>

          <p className="mt-4 text-center font-display text-[1.15rem] font-bold leading-tight tracking-[-0.02em] text-[#111827]">
            {occasion.lyric.title}
          </p>

          <div className="mt-3 h-1 rounded-full bg-[#FFE0DF]">
            <div className="h-full w-[38%] rounded-full bg-[#FF5A5F]" />
          </div>
          <div className="mt-1 flex justify-between text-[9px] tabular-nums text-gray-400">
            <span>1:04</span>
            <span>2:48</span>
          </div>

          <div className="mt-2 flex items-center justify-center gap-5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-emerald-500">
              <Share2 className="h-4 w-4" />
            </span>
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FF5A5F] text-white">
              <Pause className="h-5 w-5 fill-white" />
            </span>
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-gray-700">
              <Download className="h-4 w-4" />
            </span>
          </div>

          <div className="mt-4 rounded-xl bg-[#FFF4F2] px-3 py-2.5 text-center">
            <p className="text-[9px] font-semibold text-[#FF5A5F]">Letra</p>
            <p className="mt-0.5 text-[10.5px] leading-snug text-gray-700">{occasion.lyric.lines[0]}</p>
            <p className="text-[10.5px] leading-snug text-gray-400">{occasion.lyric.lines[1]}</p>
          </div>
        </div>
      </div>
    </div>
  )
}

const actions = [
  { icon: Play, label: "Ouvir" },
  { icon: Download, label: "Baixar" },
  { icon: Share2, label: "Compartilhar no WhatsApp" },
]

export default function GiftPhone({ occasion }: { occasion: Occasion }) {
  return (
    <section data-gift aria-labelledby="chega-assim" className="relative overflow-hidden bg-[#111827] text-white">
      <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 py-24 lg:grid-cols-[1fr_1fr] lg:gap-16 lg:px-8 lg:py-32">
        {/* a caixa se abre atrás do celular; o celular nunca fica coberto */}
        <div className="relative mx-auto flex h-[600px] w-full max-w-[460px] items-center justify-center lg:h-[680px]">
          <div
            data-glow
            aria-hidden="true"
            className="absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,90,95,0.55)_0%,rgba(255,90,95,0.12)_45%,transparent_70%)]"
          />
          <div
            data-lid-left
            aria-hidden="true"
            className="absolute bottom-10 left-0 h-[150px] w-[46%] origin-bottom-right -rotate-[10deg] rounded-[14px] bg-[#FF5A5F] shadow-2xl"
          >
            <span className="absolute inset-y-0 right-7 w-5 bg-[#FFF4F2]/90" />
          </div>
          <div
            data-lid-right
            aria-hidden="true"
            className="absolute bottom-10 right-0 h-[150px] w-[46%] origin-bottom-left rotate-[10deg] rounded-[14px] bg-[#FF5A5F] shadow-2xl"
          >
            <span className="absolute inset-y-0 left-7 w-5 bg-[#FFF4F2]/90" />
          </div>
          <div data-phone className="relative z-10">
            <Phone occasion={occasion} />
          </div>
        </div>

        <div className="max-w-md">
          <h2
            id="chega-assim"
            className="font-display text-[2.4rem] font-bold leading-[1.02] tracking-[-0.04em] text-balance lg:text-[3.6rem]"
          >
            Um link para dar de presente
          </h2>
          <p className="mt-5 flex items-center gap-2.5 text-[1.08rem] text-white/75">
            <Mail className="h-5 w-5 shrink-0 text-[#FF8A8D]" strokeWidth={1.8} aria-hidden="true" />
            Chega no seu e-mail
          </p>
          <ul className="mt-9 space-y-4">
            {actions.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center gap-3.5 text-[1.08rem] font-medium">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-[#FF8A8D] ring-1 ring-white/10">
                  <Icon className="h-[18px] w-[18px]" strokeWidth={1.9} aria-hidden="true" />
                </span>
                {label}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
