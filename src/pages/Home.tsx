import React, { useRef } from "react"
import { MotionConfig } from "motion/react"
import { usePlayer } from "../contexts/PlayerContext"
import { exampleSongs } from "../data/examples"
import { occasions } from "../data/occasions"
import { FEATURED } from "../data/featured"
import Hero from "../components/landing/Hero"
import GiftPlayer from "../components/landing/GiftPlayer"
import OccasionTiles from "../components/landing/OccasionTiles"
import Steps from "../components/landing/Steps"
import { LandingFooter, PriceCall } from "../components/landing/Closing"
import StickyCta, { MINI_PLAYER_HEIGHT } from "../components/landing/StickyCta"
import { DISPLAY_FONT } from "../components/landing/LandingHeader"
import { useLandingMotion } from "../components/landing/useLandingMotion"

// Home no mesmo padrão das landings por ocasião. Carregada sob demanda (GSAP fora do pacote principal).
const generic = {
  h1: "Uma música feita para quem você ama",
  tagline: "Conte a história no chat. Ela vira canção.",
  hero: { src: "/assets/occasions/hero-home.webp", fallback: "", alt: "" },
}

const featured = FEATURED ? occasions[FEATURED] : undefined
const home = featured ?? generic

// Exemplos da Home: a música da campanha em destaque no topo e mais duas abaixo.
// Histórias fictícias, feitas no próprio 1Música.
const covers: Record<number, { cover: string; tag: string }> = {
  108: { cover: "/assets/occasions/hero-ano-novo.webp", tag: "Feliz ano novo" },
  101: { cover: "/assets/occasions/hero-mae.webp", tag: "Para você, mãe" },
  102: { cover: "/assets/occasions/hero-pai.webp", tag: "Para você, pai" },
}

function Example({ id }: { id: number }) {
  const song = exampleSongs.find((s) => s.id === id)
  if (!song) return null
  const c = covers[song.id] ?? { cover: "", tag: "Exemplo" }
  return <GiftPlayer song={song} cover={c.cover} coverFallback="" giftTag={c.tag} label="Exemplo feito no 1Música" />
}

export default function Home() {
  const { currentTrack } = usePlayer()
  const root = useRef<HTMLDivElement>(null)
  useLandingMotion(root, "home")

  return (
    <MotionConfig reducedMotion="user">
      {/* React 19 leva estes links para o <head> */}
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link rel="stylesheet" href={DISPLAY_FONT} precedence="default" />

      <div
        ref={root}
        className="landing min-h-dvh overflow-x-clip bg-white text-[#111827] antialiased"
        style={{ paddingBottom: currentTrack ? MINI_PLAYER_HEIGHT + 8 : undefined }}
      >
        <main>
          <Hero occasion={home} gift={<Example id={108} />} account />

          {/* os outros dois exemplos reais */}
          <section aria-labelledby="ouca" className="bg-[#FBF1EA]">
            <div className="mx-auto max-w-6xl px-5 pb-20 pt-16 lg:px-8 lg:pb-24 lg:pt-20">
              <h2
                id="ouca"
                className="font-display text-[2.2rem] font-bold leading-none tracking-[-0.04em] text-[#111827] lg:text-[3.4rem]"
              >
                Ouça mais exemplos
              </h2>
              <div className="mt-10 grid gap-5 lg:mt-12 lg:grid-cols-2 lg:gap-6">
                <Example id={101} />
                <Example id={102} />
              </div>
            </div>
          </section>

          <OccasionTiles />
          <Steps />
          <PriceCall occasion={home} />
          <div className="h-20 lg:h-28" aria-hidden="true" />
        </main>
        <LandingFooter />
        <div className="h-24 lg:hidden" aria-hidden="true" />
      </div>

      <StickyCta />
    </MotionConfig>
  )
}
