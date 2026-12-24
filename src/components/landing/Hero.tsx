import React, { useState } from "react"
import type { Occasion } from "../../data/occasions"
import CtaLink from "./CtaLink"
import LandingHeader from "./LandingHeader"
import { FIRST_SONG_COUPON, useFirstSongFree } from "../../lib/useFirstSongFree"

// Foto em largura total com o assunto à direita. No desktop o texto e o presente
// ficam na área calma da esquerda; no celular a foto vem depois do título.
// Sem a foto, usa a ilustração da ocasião sobre o rosa da marca.
export default function Hero({
  occasion,
  gift,
  account = false,
}: {
  occasion: Pick<Occasion, "h1" | "tagline" | "hero" | "maskTagline">
  gift?: React.ReactNode
  /** mostra Menu e Sair para quem já entrou (usado na Home) */
  account?: boolean
}) {
  const [photoOk, setPhotoOk] = useState(true)
  const firstFree = useFirstSongFree()

  const photo = photoOk ? (
    <img
      src={occasion.hero.src}
      alt={occasion.hero.alt}
      width={1248}
      height={832}
      fetchPriority="high"
      onError={() => setPhotoOk(false)}
      data-hero-photo
      className="absolute inset-0 h-full w-full object-cover object-[72%_center] will-change-transform lg:object-[right_center]"
    />
  ) : (
    <div className="absolute inset-0 overflow-hidden bg-gradient-to-br from-[#FFE4E1] to-[#FFC9C6]">
      {/* sem foto: um disco grande da marca, e a ilustração da ocasião se existir */}
      <div
        data-hero-photo
        aria-hidden="true"
        className="vinyl absolute -right-[18%] top-1/2 aspect-square w-[78%] -translate-y-1/2 rounded-full opacity-90 lg:-right-[6%] lg:w-[46%]"
      />
      {occasion.hero.fallback && (
      <img
        src={occasion.hero.fallback}
        onError={(e) => (e.currentTarget.style.visibility = "hidden")}
        alt={occasion.hero.alt}
        width={400}
        height={260}
        className="absolute bottom-[8%] right-[4%] w-[70%] max-w-[560px] lg:bottom-[14%] lg:w-[44%]"
      />
      )}
    </div>
  )

  return (
    <section data-hero className="relative isolate overflow-hidden bg-[#FBF1EA]" aria-labelledby="titulo">
      {/* foto: fundo no desktop */}
      <div className="absolute inset-x-0 -top-[10%] bottom-0 -z-10 hidden lg:block">
        <div data-hero-parallax className="absolute inset-0 overflow-hidden">
          {photo}
        </div>
        <div className="absolute inset-0 bg-[linear-gradient(90deg,#FBF1EA_0%,rgba(251,241,234,0.92)_30%,rgba(251,241,234,0.35)_52%,rgba(251,241,234,0)_68%)]" />
      </div>

      <LandingHeader account={account} />

      <div className="mx-auto max-w-6xl px-5 pb-0 pt-6 lg:min-h-[700px] lg:px-8 lg:pb-20 lg:pt-14">
        <div className="max-w-[560px]">
          <h1
            id="titulo"
            data-hero-title
            className="font-display text-[2.6rem] font-bold leading-[0.98] tracking-[-0.045em] text-[#111827] text-balance sm:text-[3.4rem] lg:text-[4.6rem]"
          >
            {occasion.h1}
          </h1>
          <p data-hero-rise data-clarity-mask={occasion.maskTagline || undefined} className="mt-4 max-w-[34ch] text-balance text-[1.08rem] leading-snug text-[#4B3B36] lg:mt-6 lg:text-[1.3rem]">
            {occasion.tagline}
          </p>
          {firstFree && (
            <p className="mt-4 max-w-[38ch] rounded-2xl bg-white px-4 py-3 text-[0.98rem] leading-snug text-[#111827] ring-1 ring-[#FF5A5F]/40">
              <strong>Sua primeira música é grátis.</strong> Use o cupom{" "}
              <strong className="whitespace-nowrap text-[#C42D33]">{FIRST_SONG_COUPON}</strong> no pagamento.
            </p>
          )}
          <div data-hero-rise className="mt-7 hidden flex-wrap items-center gap-x-5 gap-y-3 lg:flex">
            <CtaLink />
            <span className="text-[15px] text-[#4B3B36]">Você revisa a letra antes de a música ser criada</span>
          </div>
        </div>

        {/* desktop: o presente na mesa, à esquerda */}
        {gift && (
          <div data-hero-rise className="mt-12 hidden max-w-[520px] lg:block">
            {gift}
          </div>
        )}
      </div>

      {/* celular: foto abaixo do título, presente sobreposto */}
      <div className="lg:hidden">
        <div className="relative mt-7 aspect-[5/4] w-full overflow-hidden sm:aspect-[16/10]">
          {photo}
          <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#FBF1EA] to-transparent" />
        </div>
        {gift && (
          <div data-hero-rise className="relative z-10 -mt-20 px-4 pb-2 sm:px-5">
            {gift}
          </div>
        )}
      </div>
    </section>
  )
}
