import React, { useState } from "react"

// Continua a animação do ponto em que a abertura do index.html está. Na primeira
// renderização ela ainda está na página, então a troca pelo React não dá salto.
function splashTime(): number {
  const splash = document.getElementById("splash")
  const running = splash?.getAnimations?.({ subtree: true })[0]
  return Number(running?.currentTime ?? 0)
}

/**
 * Logo animada: a tampa do presente pula e a nota marca o compasso.
 * O CSS (.logo-anim) fica no <style> do body do index.html, porque a abertura usa
 * as mesmas classes antes do JavaScript carregar. O desenho é o de public/favicon.svg.
 */
export default function AnimatedLogo({ className = "" }: { className?: string }) {
  const [elapsed] = useState(splashTime)
  return (
    <span role="status" aria-label="Carregando" className={`inline-block ${className}`}>
      <svg
        viewBox="0 0 100 100"
        aria-hidden="true"
        className="logo-anim"
        style={{ "--logo-delay": `${-elapsed}ms` } as React.CSSProperties}
      >
        <rect width="100" height="100" rx="22" fill="#FF5A5F" />
        <g className="logo-lid">
          <path d="M50 33C44 18 28 17 28 26c0 6 10 7 22 7zM50 33c6-15 22-16 22-7 0 6-10 7-22 7z" fill="none" stroke="#fff" strokeWidth="5.5" strokeLinejoin="round" />
          <rect x="19" y="33" width="62" height="13" rx="4" fill="#fff" />
        </g>
        <g className="logo-box">
          <path d="M24 49.5h52V77a6 6 0 0 1-6 6H30a6 6 0 0 1-6-6z" fill="#fff" />
          <g className="logo-note" fill="#FF5A5F">
            <path d="M50.5 48h6v22h-6z" />
            <ellipse cx="47" cy="70.5" rx="9.8" ry="7.6" transform="rotate(-18 47 70.5)" />
          </g>
        </g>
      </svg>
    </span>
  )
}

/** Tela cheia de carregamento, igual à abertura do index.html (#splash). */
export function LogoScreen() {
  return (
    <div className="logo-screen">
      <AnimatedLogo />
    </div>
  )
}
