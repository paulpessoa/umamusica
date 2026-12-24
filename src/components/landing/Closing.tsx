import { formatBRL, priceAt } from "../../types"
import React from "react"
import { Plus } from "lucide-react"
import type { Occasion } from "../../data/occasions"
import CtaLink, { focusRing } from "./CtaLink"
import { BrandMark } from "./LandingHeader"
import { tagUx, trackUx } from "../../lib/analytics"
import { FIRST_SONG_COUPON, useFirstSongFree } from "../../lib/useFirstSongFree"

export function PriceCall({
  occasion,
  note = "Indique um amigo: quando ele comprar a primeira música, vocês dois ganham 1.",
}: {
  occasion: Pick<Occasion, "hero">
  note?: string
}) {
  const firstFree = useFirstSongFree()
  return (
    <section aria-labelledby="preco" className="px-3 sm:px-5 lg:px-8">
      <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[36px] bg-[#FF5A5F] px-7 py-14 text-white lg:px-16 lg:py-20">
        {occasion.hero.fallback && (
        <img
          src={occasion.hero.fallback}
          onError={(e) => (e.currentTarget.style.visibility = "hidden")}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-6 -right-10 w-[300px] opacity-20 [filter:brightness(0)_invert(1)] sm:w-[380px] lg:right-6 lg:w-[460px]"
        />
        )}
        <div className="relative">
          <h2 id="preco" className="font-display font-bold leading-[0.9] tracking-[-0.05em]">
            <span data-price className="block text-[4.6rem] sm:text-[6rem] lg:text-[8.5rem]">{formatBRL(priceAt())}</span>
            <span className="mt-3 block text-[1.5rem] tracking-[-0.03em] lg:text-[2rem]">por música, via Pix</span>
          </h2>
          {firstFree && (
            <p className="mt-4 text-[1.15rem] font-semibold lg:text-[1.35rem]">
              A primeira é grátis com o cupom <span className="whitespace-nowrap">{FIRST_SONG_COUPON}</span>.
            </p>
          )}
          <p className="mt-4 text-[1.05rem] text-white/90 lg:text-[1.2rem]">{note}</p>
          <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-3">
            <CtaLink variant="light" />
            <span className="text-[15px] text-white/90">Você revisa a letra antes de a música ser criada</span>
          </div>
        </div>
      </div>
    </section>
  )
}

export function LandingFaq({ occasion }: { occasion: Occasion }) {
  return (
    <section aria-labelledby="duvidas" className="mx-auto max-w-3xl px-5 py-20 lg:px-8 lg:py-28">
      <h2
        id="duvidas"
        className="font-display text-[2.2rem] font-bold leading-none tracking-[-0.04em] text-[#111827] lg:text-[3rem]"
      >
        Dúvidas
      </h2>
      <div className="mt-8 divide-y divide-[#F1E4DE] border-y border-[#F1E4DE]">
        {occasion.faq.slice(0, 3).map((f) => (
          <details
            key={f.q}
            onToggle={(e) => {
              if (!e.currentTarget.open) return
              trackUx("duvida_aberta")
              tagUx("duvida", "landing")
            }}
            className="group"
          >
            <summary
              className={`flex cursor-pointer list-none items-center justify-between gap-4 rounded-lg py-5 text-[1.08rem] font-semibold text-[#111827] [&::-webkit-details-marker]:hidden ${focusRing}`}
            >
              {f.q}
              <Plus
                className="h-5 w-5 shrink-0 text-[#FF5A5F] transition-transform duration-200 group-open:rotate-45"
                aria-hidden="true"
              />
            </summary>
            <p className="-mt-1 pb-5 pr-8 text-[1rem] leading-relaxed text-[#4B3B36]">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  )
}

export function LandingFooter() {
  const link = `rounded text-gray-600 hover:text-[#111827] ${focusRing}`
  return (
    <footer className="border-t border-[#F1E4DE]">
      <div className="mx-auto flex max-w-6xl flex-col gap-5 px-5 py-10 sm:flex-row sm:items-center sm:justify-between lg:px-8">
        <BrandMark />
        <nav aria-label="Links legais" className="flex gap-6 text-[14px]">
          <a href="/faq" className={link}>
            Perguntas frequentes
          </a>
          <a href="/termos" className={link}>
            Termos
          </a>
          <a href="/privacidade" className={link}>
            Privacidade
          </a>
        </nav>
      </div>
    </footer>
  )
}
