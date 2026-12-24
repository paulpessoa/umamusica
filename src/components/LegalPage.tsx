import React from "react"
import { useNavigate } from "react-router-dom"
import MobileFrame from "./MobileFrame"
import ScreenHeader from "./ScreenHeader"
import { trackUx } from "../lib/analytics"
import { focusRing } from "./landing/CtaLink"

export const SUPPORT_EMAIL = "contato@qisites.com.br"

export function SupportCard({ title, text }: { title: string; text: string }) {
  return (
    <div className="rounded-[28px] bg-white p-5 text-center ring-1 ring-black/5">
      <p className="text-base font-semibold text-[#111827]">{title}</p>
      <p className="mt-1 text-[15px] leading-relaxed text-[#4B3B36]">{text}</p>
      <a
        href={`mailto:${SUPPORT_EMAIL}`}
        onClick={() => trackUx("suporte_clicado")}
        className={`mt-3 inline-flex min-h-12 max-w-full items-center justify-center break-all rounded-full bg-[#111827] px-6 text-[15px] font-semibold text-white transition-colors hover:bg-black ${focusRing}`}
      >
        {SUPPORT_EMAIL}
      </a>
    </div>
  )
}

/** Termos e privacidade: os <section> entram crus e o estilo vem daqui. */
export default function LegalPage({
  title,
  intro,
  contactTitle,
  contactText,
  children
}: {
  title: string
  intro: string
  contactTitle: string
  contactText: string
  children: React.ReactNode
}) {
  const navigate = useNavigate()
  return (
    <MobileFrame>
      <div className="flex h-full flex-col overflow-y-auto bg-[#FBF1EA]">
        <ScreenHeader title={title} onBack={() => navigate(-1)} />
        <div className="space-y-4 px-5 pb-8 pt-2">
          <p className="text-base leading-relaxed text-[#4B3B36]">{intro}</p>
          <div className="space-y-6 rounded-[28px] bg-white p-5 text-[15px] leading-relaxed text-[#4B3B36] ring-1 ring-black/5 [&_a]:font-semibold [&_a]:text-[#111827] [&_a]:underline [&_h2]:mb-2 [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-[#111827] [&_li]:mt-1 [&_p+p]:mt-3 [&_strong]:text-[#111827] [&_ul]:list-disc [&_ul]:pl-5">
            {children}
          </div>
          <SupportCard title={contactTitle} text={contactText} />
        </div>
      </div>
    </MobileFrame>
  )
}
