import React, { useRef } from "react"
import { Navigate } from "react-router-dom"
import { MotionConfig } from "motion/react"
import { usePlayer } from "../contexts/PlayerContext"
import { exampleSongs } from "../data/examples"
import { occasions, type Occasion } from "../data/occasions"
import { usePageMeta } from "../lib/usePageMeta"
import Hero from "../components/landing/Hero"
import GiftPlayer from "../components/landing/GiftPlayer"
import StoryToLyrics from "../components/landing/StoryToLyrics"
import GiftPhone from "../components/landing/GiftPhone"
import Steps from "../components/landing/Steps"
import { LandingFaq, LandingFooter, PriceCall } from "../components/landing/Closing"
import StickyCta, { MINI_PLAYER_HEIGHT } from "../components/landing/StickyCta"
import { useLandingMotion } from "../components/landing/useLandingMotion"

const DISPLAY_FONT =
  "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500..800&display=swap"

// Landing promocional por ocasião (/musica-para-<slug>), em largura total.
// Todo o conteúdo está no HTML desde o carregamento; nada depende de rolagem.
// O movimento (GSAP) vive em useLandingMotion e esta página é carregada sob demanda.
export default function OccasionPage({
  occasionKey,
  override,
  priceNote,
}: {
  occasionKey: string
  /** troca textos sobre a ocasião base (usado pela página de convite) */
  override?: Partial<Occasion>
  priceNote?: string
}) {
  const occasion = occasions[occasionKey] && { ...occasions[occasionKey], ...override }
  const { currentTrack } = usePlayer()
  const root = useRef<HTMLDivElement>(null)
  useLandingMotion(root, occasionKey)

  usePageMeta({
    title: occasion?.title ?? "",
    description: occasion?.description ?? "",
    path: occasion?.path ?? "/",
  })

  if (!occasion) return <Navigate to="/" replace />

  const example = exampleSongs.find((e) => e.id === occasion.exampleId)
  const gift = example ? (
    <GiftPlayer
      song={example}
      cover={occasion.hero.src}
      coverFallback={occasion.hero.fallback}
      giftTag={occasion.giftTag}
      label={occasion.exampleLabel ?? "Exemplo real"}
    />
  ) : undefined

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
          <Hero occasion={occasion} gift={gift} />
          <StoryToLyrics occasion={occasion} />
          <GiftPhone occasion={occasion} />
          <Steps />
          <PriceCall occasion={occasion} note={priceNote} />
          <LandingFaq occasion={occasion} />
        </main>
        <LandingFooter />
        <div className="h-24 lg:hidden" aria-hidden="true" />
      </div>

      <StickyCta />
    </MotionConfig>
  )
}
