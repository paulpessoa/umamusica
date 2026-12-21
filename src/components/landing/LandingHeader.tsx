import React from "react"
import { Link } from "react-router-dom"
import CtaLink, { focusRing } from "./CtaLink"

export function BrandMark({ className = "" }: { className?: string }) {
  return (
    <Link to="/" className={`inline-flex items-center gap-2 rounded-lg ${focusRing} ${className}`}>
      <img src="/favicon.svg" alt="" width={30} height={30} className="w-[30px] h-[30px]" />
      <span className="font-display text-[1.2rem] font-bold tracking-[-0.03em] text-[#111827]">1Música</span>
    </Link>
  )
}

export default function LandingHeader() {
  return (
    <header className="relative z-20">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 lg:px-8 lg:py-5">
        <BrandMark />
        <CtaLink variant="compact" short />
      </div>
    </header>
  )
}
