import React from "react"
import { Pause, Play } from "lucide-react"
import { usePlayer } from "../contexts/PlayerContext"
import type { ExampleSong } from "../data/examples"

// Alturas fixas: desenham a "onda" e o progresso real do áudio a preenche.
const BARS = [8, 14, 22, 16, 28, 20, 12, 24, 30, 18, 14, 26, 32, 22, 16, 28, 20, 10, 18, 24, 30, 22, 14, 20, 26, 16, 12, 22, 18, 10]

export default function ExampleCard({ song }: { song: ExampleSong }) {
  const player = usePlayer()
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
    <div className="bg-[#FFF4F2] rounded-2xl p-4 text-left">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={toggle}
          aria-label={`${playing ? "Pausar" : "Ouvir"} exemplo: ${song.title}`}
          className="w-14 h-14 rounded-full bg-[#FF5A5F] hover:bg-[#e04f53] text-white flex items-center justify-center shrink-0 cursor-pointer transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A5F] focus-visible:ring-offset-2"
        >
          {playing ? <Pause className="w-5 h-5 fill-white" /> : <Play className="w-5 h-5 fill-white ml-0.5" />}
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-gray-900 leading-tight">{song.title}</p>
          <p className="text-xs text-gray-600 leading-snug">
            {song.genre}. {song.story}
          </p>
        </div>
        <span className="shrink-0 self-start text-[10px] text-gray-600 font-medium bg-white rounded-full px-2 py-0.5">
          Exemplo
        </span>
      </div>
      <div className="mt-3 flex items-center gap-[3px] h-8" aria-hidden="true">
        {BARS.map((h, i) => (
          <span
            key={i}
            style={{ height: h }}
            className={`flex-1 rounded-full ${i / BARS.length < progress ? "bg-[#FF5A5F]" : "bg-[#FFD0D0]"}`}
          />
        ))}
      </div>
    </div>
  )
}
