import React from "react"
import { MotionConfig } from "motion/react"
import { Link } from "react-router-dom"
import { usePlayer } from "../contexts/PlayerContext"
import LandingHeader, { DISPLAY_FONT } from "./landing/LandingHeader"
import { LandingFooter } from "./landing/Closing"
import { MINI_PLAYER_HEIGHT } from "./landing/StickyCta"
import { focusRing } from "./landing/CtaLink"
import VinylDisc from "./VinylDisc"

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

/** Link de música que não existe, foi apagada ou ainda não é pública. */
export function SongUnavailable({ loggedIn }: { loggedIn: boolean }) {
  const pill = `inline-flex items-center justify-center rounded-full px-7 py-4 text-base font-semibold transition-[background-color,transform] active:scale-[0.98] ${focusRing}`
  return (
    <SongPage>
      <section aria-labelledby="indisponivel" className="bg-[#FBF1EA]">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 pb-16 pt-4 sm:grid-cols-[auto_1fr] sm:items-center sm:gap-10 lg:gap-16 lg:px-8 lg:pb-28 lg:pt-12">
          <VinylDisc spinning={false} named className="h-[180px] w-[180px] lg:h-[320px] lg:w-[320px]" />
          <div role="status" className="min-w-0">
            <h1
              id="indisponivel"
              className="font-display text-[2.2rem] font-bold leading-[0.98] tracking-[-0.045em] text-balance lg:text-[3.8rem]"
            >
              Esta música não está disponível
            </h1>
            <p className="mt-4 max-w-[42ch] text-[1.05rem] leading-snug text-[#4B3B36] lg:text-[1.2rem]">
              {loggedIn
                ? "Ela pode ter sido apagada, ou o link está incompleto. Confira se ela está nas suas músicas."
                : "Ela pode ter sido apagada, ou o link está incompleto. Se a música é sua, entre na conta para ver."}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/" className={`${pill} bg-[#FF5A5F] text-white hover:bg-[#e94b50]`}>
                Ir para o início
              </Link>
              <Link
                to={loggedIn ? "/minhas-musicas" : "/login"}
                className={`${pill} bg-white text-[#111827] ring-1 ring-black/5 hover:bg-[#FFF4F2]`}
              >
                {loggedIn ? "Minhas músicas" : "Entrar na conta"}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </SongPage>
  )
}
