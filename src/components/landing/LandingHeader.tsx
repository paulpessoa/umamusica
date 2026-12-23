import PromoBanner from "../PromoBanner"
import React from "react"
import { Link } from "react-router-dom"
import { useAuth } from "../../contexts/AuthContext"
import CtaLink, { focusRing } from "./CtaLink"

/** Fonte de títulos das landings (carregada só nas páginas que a usam). */
export const DISPLAY_FONT =
  "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500..800&display=swap"

export function BrandMark({ className = "" }: { className?: string }) {
  return (
    <Link to="/" className={`inline-flex items-center gap-2 rounded-lg ${focusRing} ${className}`}>
      <img src="/favicon.svg" alt="" width={30} height={30} className="w-[30px] h-[30px]" />
      <span className="font-display text-[1.2rem] font-bold tracking-[-0.03em] text-[#111827]">1Música</span>
    </Link>
  )
}

// account: mostra Menu e Sair para quem já entrou (a Home precisa; as ocasiões não).
export default function LandingHeader({ account = false, promo = true }: { account?: boolean; promo?: boolean }) {
  const { user, logout } = useAuth()
  const showAccount = account && !!user
  return (
    <header className="relative z-20">
      {promo && <PromoBanner />}
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 py-4 lg:px-8 lg:py-5">
        <BrandMark />
        <div className="flex items-center gap-1 sm:gap-3">
          {showAccount && (
            <>
              <Link
                to="/menu"
                className={`rounded-full bg-white/85 px-3 py-2 text-[15px] backdrop-blur-sm font-semibold text-[#111827] hover:text-[#FF5A5F] ${focusRing}`}
              >
                Menu
              </Link>
              <button
                type="button"
                onClick={logout}
                className={`cursor-pointer rounded-full bg-white/85 px-3 py-2 text-[15px] font-semibold text-[#111827] backdrop-blur-sm hover:text-[#FF5A5F] ${focusRing}`}
              >
                Sair
              </button>
            </>
          )}
          {/* no celular o CTA fixo já aparece; com Menu e Sair o topo fica só com eles */}
          <span className={showAccount ? "hidden sm:inline-flex" : "inline-flex"}>
            <CtaLink variant="compact" short />
          </span>
        </div>
      </div>
    </header>
  )
}
