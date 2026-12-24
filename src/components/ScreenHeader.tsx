import React from "react"
import { ArrowLeft } from "lucide-react"
import { focusRing } from "./landing/CtaLink"

/** Voltar e título das telas do menu. A marca e o Menu/Sair ficam na moldura. */
export default function ScreenHeader({ title, onBack }: { title: string; onBack: () => void }) {
  return (
    <div className="sticky top-0 z-10 flex items-center gap-3 bg-[#FBF1EA] px-5 py-3">
      <button
        type="button"
        onClick={onBack}
        aria-label="Voltar"
        className={`flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white text-[#111827] ring-1 ring-black/5 transition-colors hover:bg-[#FFF4F2] ${focusRing}`}
      >
        <ArrowLeft className="h-5 w-5" aria-hidden="true" />
      </button>
      <h1 className="font-display text-[1.75rem] font-bold leading-[0.98] tracking-[-0.045em] text-[#111827] text-balance">
        {title}
      </h1>
    </div>
  )
}
