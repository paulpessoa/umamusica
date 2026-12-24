import { formatBRL, priceAt } from "../../types"
import React from "react"
import { Link } from "react-router-dom"
import { useAuth } from "../../contexts/AuthContext"
import { track } from "../../lib/analytics"
import { useFirstSongFree } from "../../lib/useFirstSongFree"

export const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF5A5F] focus-visible:ring-offset-2"

type Variant = "primary" | "light" | "compact"

const styles: Record<Variant, string> = {
  primary:
    "bg-[#FF5A5F] hover:bg-[#e94b50] text-white px-7 py-4 text-base shadow-[0_14px_30px_-12px_rgba(255,90,95,0.8)]",
  light: "bg-white hover:bg-[#FFF4F2] text-[#111827] px-7 py-4 text-base",
  compact: "bg-[#111827] hover:bg-black text-white px-4 py-2.5 text-sm",
}

// Link de verdade (o Google segue), com o texto que muda para quem já entrou.
export default function CtaLink({
  variant = "primary",
  className = "",
  short = false,
}: {
  variant?: Variant
  className?: string
  /** versão curta para o topo */
  short?: boolean
}) {
  const { user } = useAuth()
  const firstFree = useFirstSongFree()
  const label = user
    ? "Continuar criação"
    : short
      ? "Criar música"
      : firstFree
        ? "Criar primeira música grátis"
        : `Criar música por ${formatBRL(priceAt())}`
  return (
    <Link
      to={user ? "/chat" : "/login"}
      onClick={() => track("criar_clicado")}
      className={`inline-flex items-center justify-center rounded-full font-semibold tracking-[-0.01em] transition-[background-color,transform] active:scale-[0.98] ${styles[variant]} ${focusRing} ${className}`}
    >
      {label}
    </Link>
  )
}
