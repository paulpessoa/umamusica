import React from "react"
import { ArrowDown, ArrowRight } from "lucide-react"
import type { Occasion } from "../../data/occasions"

// O que você conta no chat (dois balões) vira letra (cartão de papel).
export default function StoryToLyrics({ occasion }: { occasion: Occasion }) {
  return (
    <section data-story aria-labelledby="vira-letra" className="bg-white">
      <div className="mx-auto max-w-6xl px-5 py-20 lg:flex lg:min-h-dvh lg:flex-col lg:justify-center lg:px-8 lg:py-16">
      <h2
        id="vira-letra"
        className="font-display text-[2.2rem] font-bold leading-none tracking-[-0.04em] text-[#111827] lg:text-[3.6rem]"
      >
        Você conta.
        <br />
        Vira letra.
      </h2>

      <div className="mt-10 grid items-center gap-6 lg:mt-14 lg:grid-cols-[1fr_auto_1.1fr] lg:gap-10">
        {/* balões do chat */}
        <ul aria-label="O que você conta no chat" className="flex flex-col items-end gap-3 lg:pr-4">
          {occasion.chat.map((msg) => (
            <li
              key={msg}
              data-bubble
              className="max-w-[86%] rounded-[22px] rounded-br-md bg-[#FF5A5F] px-5 py-3.5 text-[1.02rem] leading-snug text-white shadow-[0_12px_24px_-16px_rgba(255,90,95,0.9)] lg:text-[1.1rem]"
            >
              {msg}
            </li>
          ))}
        </ul>

        <div aria-hidden="true" className="flex justify-center text-[#FF5A5F]">
          <ArrowDown className="h-7 w-7 lg:hidden" strokeWidth={1.75} />
          <ArrowRight className="hidden h-8 w-8 lg:block" strokeWidth={1.75} />
        </div>

        {/* cartão da letra */}
        <figure data-lyric-card className="relative rotate-[-1.2deg] rounded-[6px] bg-white px-7 pb-7 pt-8 shadow-[0_24px_50px_-28px_rgba(60,30,20,0.55)] ring-1 ring-[#F2E3DC] lg:px-10 lg:pb-9 lg:pt-10">
          <p data-lyric-title className="font-display text-[1.05rem] font-semibold text-[#FF5A5F]">{occasion.lyric.title}</p>
          <blockquote className="mt-3 space-y-1">
            {occasion.lyric.lines.map((l) => (
              <p
                key={l}
                data-lyric-line
                className="font-display text-[1.45rem] font-medium leading-[1.25] tracking-[-0.02em] text-[#111827] lg:text-[1.9rem]"
              >
                {l}
              </p>
            ))}
          </blockquote>
          <figcaption className="mt-6 text-[13px] text-gray-500">Exemplo ilustrativo</figcaption>
        </figure>
      </div>
      </div>
    </section>
  )
}
