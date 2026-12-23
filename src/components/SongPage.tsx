import React from "react"
import { MotionConfig } from "motion/react"
import { usePlayer } from "../contexts/PlayerContext"
import LandingHeader, { DISPLAY_FONT } from "./landing/LandingHeader"
import { LandingFooter } from "./landing/Closing"
import { MINI_PLAYER_HEIGHT } from "./landing/StickyCta"

/** Moldura da página da música, com cabeçalho, fundo e rodapé da home. Sem GSAP: não importe Hero nem GiftPlayer aqui. */
export default function SongPage({ children }: { children: React.ReactNode }) {
  const { currentTrack } = usePlayer()
  return (
    <MotionConfig reducedMotion="user">
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link rel="stylesheet" href={DISPLAY_FONT} precedence="default" />
      <div
        className="min-h-dvh overflow-x-clip bg-white text-[#111827] antialiased"
        style={{ paddingBottom: currentTrack ? MINI_PLAYER_HEIGHT + 8 : undefined }}
      >
        <div className="bg-[#FBF1EA]">
          <LandingHeader account promo={false} />
        </div>
        <main>{children}</main>
        <LandingFooter />
      </div>
    </MotionConfig>
  )
}

export function SongPageSkeleton() {
  return (
    <SongPage>
      <div role="status" aria-label="Carregando a música" className="bg-[#FBF1EA]">
        <div className="mx-auto grid max-w-6xl animate-pulse gap-8 px-5 pb-14 pt-4 motion-reduce:animate-none sm:grid-cols-[auto_1fr] sm:items-center lg:gap-16 lg:px-8 lg:pb-24 lg:pt-10">
          <div className="h-[210px] w-[210px] rounded-[14px] bg-[#F1E1D7] sm:h-[180px] sm:w-[180px] lg:h-[360px] lg:w-[360px]" />
          <div className="space-y-4">
            <div className="h-10 w-4/5 rounded-xl bg-[#F1E1D7] lg:h-16" />
            <div className="h-5 w-1/2 rounded-lg bg-[#F1E1D7]" />
            <div className="h-24 rounded-[28px] bg-white/80" />
          </div>
        </div>
      </div>
    </SongPage>
  )
}
