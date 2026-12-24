import { formatBRL, priceAt } from "../types"
import React from "react"
import { useAuth } from "../contexts/AuthContext"
import { usePlayer } from "../contexts/PlayerContext"
import { useLocation, useNavigate } from "react-router-dom"
import { BrandMark, DISPLAY_FONT } from "./landing/LandingHeader"
import { focusRing } from "./landing/CtaLink"
import { MINI_PLAYER_HEIGHT } from "./landing/StickyCta"

const accountButton = `cursor-pointer rounded-full bg-white px-2.5 py-2 text-[15px] sm:px-3.5 font-semibold text-[#111827] ring-1 ring-black/5 transition-colors hover:text-[#FF5A5F] ${focusRing}`

function Brand() {
  return (
    <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
      <BrandMark />
      <span className="whitespace-nowrap rounded-full bg-white px-2 py-0.5 text-[13px] font-semibold text-[#111827] ring-1 ring-black/5">
        {formatBRL(priceAt())}
      </span>
    </div>
  )
}

export default function MobileFrame({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { currentTrack, visiblePlayerId } = usePlayer()
  // mesma condição do MiniPlayer: ele é fixo no rodapé, então a moldura reserva a altura dele
  const player = currentTrack && currentTrack.orderId !== visiblePlayerId ? MINI_PLAYER_HEIGHT : 0
  return (
    <div
      id="mobile-frame-container"
      style={{ paddingBottom: player, "--player": `${player}px` } as React.CSSProperties}
      className="min-h-screen bg-white lg:bg-[#FBF1EA] flex items-stretch selection:bg-[#FF5A5F] selection:text-white font-sans text-gray-800 antialiased overflow-x-clip"
    >
      <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
      <link rel="stylesheet" href={DISPLAY_FONT} precedence="default" />
      <div className="flex flex-col lg:flex-row w-full min-h-[calc(100vh-var(--player))] bg-white overflow-visible">
        {/* Painel da marca (desktop). Fica parado enquanto a coluna do app rola. */}
        <div className="hidden lg:flex lg:w-1/2 lg:shrink-0 lg:sticky lg:top-0 lg:h-[calc(100dvh-var(--player))] lg:self-start flex-col gap-7 bg-[#FBF1EA] p-10 xl:p-14">
          <Brand />
          <div>
            <p className="font-display max-w-[14ch] text-[2.6rem] xl:text-[3.4rem] font-bold leading-[0.98] tracking-[-0.045em] text-[#111827] text-balance">
              Suas palavras viram música
            </p>
            <p className="mt-4 max-w-[46ch] text-[1.05rem] leading-snug text-[#4B3B36]">
              Conte a história no chat, revise a letra e receba a canção. Quando seu amigo
              comprar a dele, vocês dois ganham 1 música.
            </p>
          </div>
          <img
            src="/assets/occasions/hero-home.webp"
            alt=""
            width={1248}
            height={832}
            loading="lazy"
            className="min-h-0 w-full flex-1 rounded-[28px] object-cover object-[78%_center]"
          />
        </div>

        {/* Coluna do app */}
        <div className="flex-1 min-w-0 lg:w-1/2 lg:shrink-0 flex flex-col bg-white relative min-h-[calc(100vh-var(--player))] lg:min-h-0 lg:h-full">
          <div
            id="phone-frame"
            className="relative w-full flex-1 flex flex-col overflow-clip transition-all duration-300 min-h-0"
          >
            {/* No desktop a marca está no painel: o topo só aparece para quem entrou. */}
            <header
              id="app-brand-header"
              className={`relative z-40 bg-[#FBF1EA] px-4 py-2.5 sm:px-5 flex min-h-16 items-center justify-between gap-2 lg:justify-end shrink-0 ${user ? "" : "lg:hidden"}`}
            >
              <div className="lg:hidden">
                <Brand />
              </div>

              {user && (
                <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                  {/* na própria tela do menu o botão não levaria a lugar nenhum e repete o título */}
                  {pathname !== "/menu" && (
                    <button type="button" onClick={() => navigate("/menu")} className={accountButton}>
                      Menu
                    </button>
                  )}
                  <button type="button" onClick={logout} className={accountButton}>
                    Sair
                  </button>
                </div>
              )}
            </header>

            <main
              id="app-main-content"
              className="flex-1 flex flex-col min-h-0 relative bg-white"
            >
              {children}
            </main>
          </div>
        </div>
      </div>
    </div>
  )
}
