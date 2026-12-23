import React, { useEffect, useState } from "react"
import { PRICE_CHANGE_AT, PROMO_PRICE, REGULAR_PRICE, formatBRL } from "../types"

const pad = (n: number) => String(n).padStart(2, "0")

/** Faixa com contagem até a troca de preço. Some sozinha quando o prazo acaba. */
export default function PromoBanner() {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(id)
  }, [])

  const left = Math.floor((Date.parse(PRICE_CHANGE_AT) - now) / 1000)
  if (left <= 0) return null

  const days = Math.floor(left / 86400)
  const clock = [Math.floor(left / 3600) % 24, Math.floor(left / 60) % 60, left % 60].map(pad).join(":")

  return (
    <p className="bg-[#111827] px-3 py-2 text-center text-[13px] leading-snug text-white">
      <strong>{formatBRL(PROMO_PRICE)}</strong> até 25/12. Depois, {formatBRL(REGULAR_PRICE)}.{" "}
      <span className="whitespace-nowrap font-semibold tabular-nums text-[#FF9B9E]">
        Faltam {days > 0 ? `${days}d ` : ""}{clock}
      </span>
    </p>
  )
}
