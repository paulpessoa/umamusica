import React from "react"
import { usePlayer } from "../../contexts/PlayerContext"
import CtaLink from "./CtaLink"

/** Altura do MiniPlayer fixo no rodapé (barra de progresso + linha de controles). */
export const MINI_PLAYER_HEIGHT = 66

// CTA fixo só no celular. Sobe acima do MiniPlayer quando há faixa tocando.
export default function StickyCta() {
  const { currentTrack } = usePlayer()
  return (
    <div
      className="fixed inset-x-0 z-40 border-t border-black/5 bg-white/90 px-4 pt-3 backdrop-blur-md lg:hidden"
      style={{
        bottom: currentTrack ? MINI_PLAYER_HEIGHT : 0,
        paddingBottom: currentTrack ? 12 : "calc(12px + env(safe-area-inset-bottom))",
      }}
    >
      <CtaLink className="w-full" />
    </div>
  )
}
