import React from "react"

/** O vinil da home. Gira só enquanto toca e, ao pausar, para na posição em que está. */
export default function VinylDisc({
  spinning,
  named = false,
  className = "",
}: {
  spinning: boolean
  /** escreve a marca no selo; no disco grande é o que deixa o giro visível */
  named?: boolean
  className?: string
}) {
  return (
    <div
      aria-hidden="true"
      data-vinyl
      className={`vinyl vinyl-spin relative rounded-full [container-type:inline-size] ${className}`}
      // sem a sombra do .vinyl: ela giraria junto com o disco
      style={{ animationPlayState: spinning ? "running" : "paused", boxShadow: "none" }}
    >
      {named && (
        <span className="absolute inset-x-0 top-[35.5%] text-center font-display text-[5.6cqw] font-bold leading-none tracking-[-0.03em] text-white">
          1Música
        </span>
      )}
    </div>
  )
}
