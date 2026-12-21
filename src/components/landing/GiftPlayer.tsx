import React, { useRef, useState } from "react"
import gsap from "gsap"
import { motion } from "motion/react"
import { Pause, Play } from "lucide-react"
import { usePlayer } from "../../contexts/PlayerContext"
import type { ExampleSong } from "../../data/examples"
import { focusRing } from "./CtaLink"

// Alturas fixas da "onda"; o progresso real do áudio pinta as barras.
const BARS = [10, 16, 24, 14, 28, 20, 12, 26, 32, 18, 14, 24, 30, 22, 16, 28, 20, 12, 18, 26, 30, 20, 14, 22, 26, 16, 12, 20, 16, 10]

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`

/**
 * O presente: capa de disco com etiqueta "Para você, ..." e o vinil saindo da capa.
 * É o único movimento automático da página (no carregamento); o disco gira só enquanto toca.
 * Usa o mesmo orderId do ExampleCard, então o MiniPlayer e a Home ficam em sincronia.
 */
export default function GiftPlayer({
  song,
  cover,
  coverFallback,
  giftTag,
  label,
}: {
  song: ExampleSong
  cover: string
  coverFallback: string
  giftTag: string
  label: string
}) {
  const player = usePlayer()
  const [coverOk, setCoverOk] = useState(true)
  const [coverGone, setCoverGone] = useState(false)
  const cardRef = useRef<HTMLElement>(null)

  // Inclina o cartão na direção do ponteiro (só mouse, e só sem preferência por menos movimento).
  const canTilt = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(hover: hover) and (prefers-reduced-motion: no-preference)").matches
  const onMove = (e: React.PointerEvent) => {
    const el = cardRef.current
    if (!el || e.pointerType !== "mouse" || !canTilt()) return
    const r = el.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width - 0.5
    const py = (e.clientY - r.top) / r.height - 0.5
    gsap.to(el, { rotateY: px * 10, rotateX: -py * 10, transformPerspective: 900, duration: 0.5, ease: "power2.out", overwrite: "auto" })
  }
  const onLeave = () => {
    if (cardRef.current) gsap.to(cardRef.current, { rotateX: 0, rotateY: 0, duration: 0.8, ease: "elastic.out(1, 0.5)", overwrite: "auto" })
  }
  const active = player.currentTrack?.orderId === String(song.id)
  const playing = active && player.isPlaying
  const progress = active && player.duration > 0 ? player.currentTime / player.duration : 0

  const toggle = () => {
    if (active) player.togglePlay()
    else
      player.playTrack({
        orderId: String(song.id),
        title: song.title,
        artistName: "1Música (exemplo)",
        src: song.audioUrl,
      })
  }

  return (
    <figure
      ref={cardRef}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      aria-label={`Ouça um exemplo: ${song.title}`}
      className="relative flex items-center gap-5 rounded-[28px] bg-white/95 p-4 pr-5 shadow-[0_30px_60px_-24px_rgba(60,30,20,0.45)] ring-1 ring-black/5 backdrop-blur sm:gap-6 sm:p-5"
    >
      {/* capa + disco */}
      <div className="relative h-[112px] w-[112px] shrink-0 mr-[46px] sm:h-[140px] sm:w-[140px] sm:mr-[58px]">
        <motion.div
          aria-hidden="true"
          className="absolute inset-[5%]"
          initial={{ x: "0%", rotate: -60 }}
          animate={{ x: "41%", rotate: 0 }}
          transition={{ type: "spring", stiffness: 55, damping: 13, delay: 1.1 }}
        >
          <div className="vinyl vinyl-spin h-full w-full rounded-full" style={{ animationPlayState: playing ? "running" : "paused" }} />
        </motion.div>

        <div className="absolute inset-0 overflow-hidden rounded-[10px] bg-[#FFE4E4] shadow-[0_10px_24px_-10px_rgba(17,24,39,0.55)]">
          {coverGone ? (
            <img src="/favicon.svg" alt="" className="absolute left-1/2 top-1/2 w-[38%] -translate-x-1/2 -translate-y-1/2" />
          ) : (
          <img
            src={coverOk ? cover : coverFallback}
            onError={() => (coverOk && coverFallback ? setCoverOk(false) : setCoverGone(true))}
            alt=""
            className={`h-full w-full ${coverOk ? "object-cover object-[78%_60%] scale-[1.35]" : "object-contain p-2"}`}
          />
          )}
        </div>
        <span className="absolute -bottom-2.5 -left-2 rotate-[-5deg] whitespace-nowrap rounded-md bg-[#FF5A5F] px-2.5 py-1 font-display text-[13px] font-semibold text-white shadow-md">
          {giftTag}
        </span>
      </div>

      {/* informações e controle */}
      <figcaption className="min-w-0 flex-1">
        <p className="text-[12px] text-gray-500">{label}</p>
        <p className="mt-0.5 font-display text-[1.25rem] font-bold leading-tight tracking-[-0.02em] text-[#111827] sm:text-[1.45rem]">
          {song.title}
        </p>
        <p className="mt-0.5 truncate text-[13px] text-gray-600">{song.genre}</p>

        <div className="mt-3 flex items-center gap-3">
          <button
            type="button"
            onClick={toggle}
            aria-label={`${playing ? "Pausar" : "Ouvir"} exemplo: ${song.title}`}
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#111827] text-white transition-transform hover:bg-black active:scale-95 ${focusRing}`}
          >
            {playing ? <Pause className="h-4 w-4 fill-white" /> : <Play className="ml-0.5 h-4 w-4 fill-white" />}
          </button>
          <div className="flex h-8 min-w-0 flex-1 items-center gap-[2px]" aria-hidden="true">
            {BARS.map((h, i) => (
              <span
                key={i}
                style={{ height: h, animationDelay: `${(i % 7) * -0.13}s` }}
                className={`flex-1 rounded-full transition-colors ${playing ? "wave-live" : ""} ${i / BARS.length < progress ? "bg-[#FF5A5F]" : "bg-[#FFD3D2]"}`}
              />
            ))}
          </div>
          <span className="hidden w-9 shrink-0 text-right text-[12px] tabular-nums text-gray-500 sm:block">
            {active && player.duration > 0 ? fmt(player.currentTime) : "Ouvir"}
          </span>
        </div>
      </figcaption>
    </figure>
  )
}
