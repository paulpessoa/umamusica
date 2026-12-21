import React from "react"
import type { Occasion } from "../data/occasions"

// Painel esquerdo do desktop nas páginas por ocasião: fala da ocasião e mostra o chat.
export default function OccasionAside({ occasion }: { occasion: Occasion }) {
  return (
    <div className="relative z-10 flex flex-col gap-5 max-w-md">
      <img src={occasion.image.src} alt="" width={400} height={260} className="w-full max-w-[260px] h-auto" />
      <p className="text-3xl font-extrabold text-gray-950 leading-tight tracking-tight text-balance">
        {occasion.h1}
      </p>
      <ul className="space-y-2" aria-label="Exemplos de perguntas do chat">
        {occasion.questions.slice(0, 3).map((q) => (
          <li key={q} className="bg-white text-gray-800 text-sm rounded-2xl rounded-bl-md px-4 py-2.5 w-fit">
            {q}
          </li>
        ))}
      </ul>
    </div>
  )
}
