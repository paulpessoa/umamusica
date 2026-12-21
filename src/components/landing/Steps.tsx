import React from "react"
import { Mail, MessageCircle, PenLine } from "lucide-react"

const steps = [
  { icon: MessageCircle, label: "Conte a história" },
  { icon: PenLine, label: "Revise a letra" },
  { icon: Mail, label: "Receba por e-mail" },
]

// Três passos numa linha só, ligados por um traço. Sem cartões.
export default function Steps() {
  return (
    <section data-steps aria-labelledby="como-funciona" className="mx-auto max-w-6xl px-5 py-20 lg:px-8 lg:py-28">
      <h2
        id="como-funciona"
        className="font-display text-[2.2rem] font-bold leading-none tracking-[-0.04em] text-[#111827] lg:text-[3.4rem]"
      >
        Como funciona
      </h2>
      <ol className="relative mt-10 grid gap-8 sm:grid-cols-3 sm:gap-6 lg:mt-14">
        <span
          data-steps-line
          aria-hidden="true"
          className="absolute left-7 top-7 hidden h-px w-[calc(66.6%)] bg-[#FFC9C6] sm:block"
        />
        {steps.map(({ icon: Icon, label }, i) => (
          <li key={label} className="relative flex items-center gap-4 sm:flex-col sm:items-start">
            <span className="relative flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#FF5A5F] text-white shadow-[0_0_0_8px_#fff]">
              <Icon className="h-6 w-6" strokeWidth={1.9} aria-hidden="true" />
            </span>
            <span className="font-display text-[1.35rem] font-semibold tracking-[-0.02em] text-[#111827] lg:text-[1.6rem]">
              <span className="sr-only">{i + 1}. </span>
              {label}
            </span>
          </li>
        ))}
      </ol>
    </section>
  )
}
