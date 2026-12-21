import React from "react"
import type { Occasion } from "../data/occasions"

// Painel esquerdo do desktop nas páginas por ocasião: ilustração e o que pesa na decisão,
// sem repetir o título nem as perguntas que já estão na coluna da direita.
export default function OccasionAside({ occasion }: { occasion: Occasion }) {
  return (
    <div className="relative z-10 flex flex-col gap-6 max-w-md">
      <img src={occasion.image.src} alt={occasion.image.alt} width={400} height={260} className="w-full max-w-sm h-auto" />
      <p className="text-3xl font-extrabold text-gray-950 leading-tight tracking-tight text-balance">
        Você lê a letra antes de pagar.
      </p>
      <p className="text-base text-gray-600 leading-relaxed">
        A música custa R$ 1,00 via Pix, ou sai de graça quando você indica um amigo.
      </p>
    </div>
  )
}
