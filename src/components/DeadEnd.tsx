import React from "react"
import { useNavigate } from "react-router-dom"
import MobileFrame from "./MobileFrame"
import VinylDisc from "./VinylDisc"
import { focusRing } from "./landing/CtaLink"

/** Telas sem saída (404, convite que não vale): o disco, a explicação e a volta para a home. */
export default function DeadEnd({ title, text, action }: { title: string; text: string; action: string }) {
  const navigate = useNavigate()
  return (
    <MobileFrame>
      <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto bg-[#FBF1EA] px-5 py-8">
        <div className="w-full max-w-md rounded-[28px] bg-white px-6 py-8 text-center ring-1 ring-black/5">
          <VinylDisc spinning={false} named className="mx-auto h-32 w-32" />
          <h1 className="mt-6 font-display text-[2rem] font-bold leading-[0.98] tracking-[-0.045em] text-[#111827] text-balance">
            {title}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-[#4B3B36]">{text}</p>
          <button
            onClick={() => navigate("/")}
            className={`mt-6 min-h-12 w-full cursor-pointer rounded-full bg-[#FF5A5F] px-6 text-base font-semibold text-white transition-colors hover:bg-[#e94b50] ${focusRing}`}
          >
            {action}
          </button>
        </div>
      </div>
    </MobileFrame>
  )
}
