import React, { useEffect, useRef } from "react"
import { X } from "lucide-react"
import { QRCodeCanvas } from "qrcode.react"
import { DISPLAY_FONT } from "./landing/LandingHeader"
import { focusRing } from "./landing/CtaLink"

/** Mesmo link, marcado como vindo do QR: conta novas aparecem assim em /admin/custos. */
function withQrSource(link: string) {
  const url = new URL(link)
  url.searchParams.set("utm_source", "qr")
  return url.toString()
}

/** Janela com o QR Code de um link. É gerado no aparelho: o link não sai para nenhum serviço. */
export default function QrShare({
  link,
  title,
  hint,
  onClose
}: {
  link: string
  title: string
  hint: string
  onClose: () => void
}) {
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("keydown", onKey)
      opener?.focus()
    }
    // só na abertura: onClose é uma função nova a cada render
  }, [])

  return (
    // acima do mini player (z-50) e abaixo do aviso de cookies (z-60)
    <div
      className="fixed inset-0 z-[55] flex items-center justify-center bg-black/60 p-3"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <link rel="stylesheet" href={DISPLAY_FONT} precedence="default" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="max-h-[94dvh] w-full max-w-sm overflow-y-auto rounded-[28px] bg-white p-5 text-center shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 text-left">
          <div>
            <h2 className="font-display text-[1.6rem] font-bold leading-[0.98] tracking-[-0.045em] text-[#111827]">
              {title}
            </h2>
            <p className="mt-1.5 text-[14px] leading-snug text-[#4B3B36]">{hint}</p>
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className={`-mr-1 -mt-1 flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#4B3B36] transition-colors hover:bg-[#FFF4F2] ${focusRing}`}
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        {/* o QR leva o link pessoal: fica fora das gravações */}
        <div data-clarity-mask="true" className="mt-3 flex justify-center">
          <QRCodeCanvas
            value={withQrSource(link)}
            size={512}
            level="M"
            marginSize={4}
            title={title}
            // desenhado em 512 para não borrar; o tamanho na tela cabe no celular deitado
            style={{ width: "min(280px, 56dvh, 100%)", height: "auto" }}
          />
        </div>
      </div>
    </div>
  )
}
