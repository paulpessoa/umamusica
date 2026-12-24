import React from "react"
import { X } from "lucide-react"
import { motion, AnimatePresence } from "motion/react"
import { DISPLAY_FONT } from "./landing/LandingHeader"
import { focusRing } from "./landing/CtaLink"

export const sheetField =
  "w-full rounded-2xl border border-black/15 bg-white px-4 text-base text-[#111827] focus:border-transparent focus:outline-none focus:ring-2 focus:ring-[#FF5A5F]"

/** A janela das duas exclusões (música e conta). Quem usa cuida do que acontece ao confirmar. */
export default function DeleteSheet({
  isOpen,
  onClose,
  onConfirm,
  isLoading,
  canConfirm,
  title,
  subtitle,
  warning,
  question,
  reasons,
  reason,
  onReason,
  showDetails,
  details,
  onDetails,
  error,
  confirmLabel,
  children,
  footnote
}: {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  isLoading: boolean
  canConfirm: boolean
  title: string
  subtitle: string
  warning: React.ReactNode
  question: string
  reasons: { value: string; label: string }[]
  reason: string
  onReason: (value: string) => void
  showDetails: boolean
  details: string
  onDetails: (value: string) => void
  error: string | null
  confirmLabel: string
  children?: React.ReactNode
  footnote?: string
}) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          // acima do mini player (z-50) e abaixo do aviso de cookies (z-60)
          className="fixed inset-0 z-[55] flex items-end justify-center bg-black/50 p-3 sm:items-center"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isLoading) onClose()
          }}
        >
          <link rel="stylesheet" href={DISPLAY_FONT} precedence="default" />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
            className="max-h-[92dvh] w-full space-y-4 overflow-y-auto rounded-[28px] bg-white p-5 text-left shadow-2xl sm:max-w-md sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-[1.6rem] font-bold leading-[0.98] tracking-[-0.045em] text-[#111827]">
                  {title}
                </h2>
                <p className="mt-1.5 text-[13px] text-[#4B3B36]">{subtitle}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                disabled={isLoading}
                aria-label="Fechar"
                className={`-mr-1 -mt-1 flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#4B3B36] transition-colors hover:bg-[#FFF4F2] disabled:opacity-50 ${focusRing}`}
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <p className="rounded-2xl bg-rose-50 p-4 text-[15px] leading-relaxed text-rose-800">{warning}</p>

            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-[#111827]">{question}</legend>
              <div className="divide-y divide-black/5 overflow-hidden rounded-2xl ring-1 ring-black/10">
                {reasons.map((item) => (
                  <label
                    key={item.value}
                    className="flex min-h-12 cursor-pointer items-center gap-3 px-4 py-2.5 transition-colors hover:bg-[#FFF4F2] has-[:checked]:bg-[#FFF4F2]"
                  >
                    <input
                      type="radio"
                      name="delete_reason"
                      value={item.value}
                      checked={reason === item.value}
                      onChange={(e) => onReason(e.target.value)}
                      disabled={isLoading}
                      className="h-5 w-5 shrink-0 cursor-pointer accent-[#FF5A5F]"
                    />
                    <span className="flex-1 text-[15px] text-[#111827]">{item.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            {showDetails && (
              <motion.label
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                className="block"
              >
                <span className="mb-2 block text-sm font-semibold text-[#111827]">Detalhes adicionais (opcional)</span>
                <textarea
                  value={details}
                  onChange={(e) => onDetails(e.target.value)}
                  disabled={isLoading}
                  placeholder="Conte-nos o que podemos melhorar..."
                  rows={3}
                  className={`${sheetField} resize-none py-3`}
                />
              </motion.label>
            )}

            {children}

            {error && (
              <p role="alert" className="rounded-2xl bg-rose-50 p-3 text-sm font-semibold text-rose-700">
                {error}
              </p>
            )}

            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <button
                type="button"
                onClick={onClose}
                disabled={isLoading}
                className={`min-h-12 flex-1 cursor-pointer rounded-full bg-white px-5 text-base font-semibold text-[#111827] ring-1 ring-black/10 transition-colors hover:bg-[#FFF4F2] disabled:opacity-50 ${focusRing}`}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={onConfirm}
                disabled={isLoading || !canConfirm}
                className={`min-h-12 flex-1 cursor-pointer rounded-full bg-rose-600 px-5 text-base font-semibold text-white transition-colors hover:bg-rose-700 disabled:cursor-default disabled:opacity-50 ${focusRing}`}
              >
                {confirmLabel}
              </button>
            </div>

            {footnote && <p className="text-center text-[13px] text-[#4B3B36]">{footnote}</p>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
