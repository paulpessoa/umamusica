import { RefObject } from "react"
import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { SplitText } from "gsap/SplitText"
import { useGSAP } from "@gsap/react"

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText)

/**
 * Movimento das landings. Regras:
 * - Sem JS (ou com prefers-reduced-motion) tudo já está no lugar e legível.
 * - Só o herói começa escondido, e só durante a entrada (cerca de 1,5 s).
 * - Fora do herói nada fica invisível: anima transform e, no máximo, opacidade parcial.
 * - Seção fixada (pin) só no desktop; no celular a rolagem é livre.
 */
export function useLandingMotion(scope: RefObject<HTMLElement | null>, key: string) {
  useGSAP(
    () => {
      const q = gsap.utils.selector(scope)
      const mm = gsap.matchMedia()

      mm.add(
        {
          motion: "(prefers-reduced-motion: no-preference)",
          desktop: "(min-width: 1024px)",
        },
        (ctx) => {
          const { motion, desktop } = ctx.conditions as { motion: boolean; desktop: boolean }
          if (!motion) return

          // 1. Herói: zoom lento da foto, título linha a linha, resto subindo.
          gsap.fromTo(q("[data-hero-photo]"), { scale: 1.14 }, { scale: 1, duration: 2.8, ease: "power2.out" })

          const title = q("[data-hero-title]")[0]
          if (title) {
            SplitText.create(title, {
              type: "lines",
              mask: "lines",
              autoSplit: true,
              onSplit: (self) =>
                gsap.from(self.lines, { yPercent: 105, duration: 1.05, ease: "expo.out", stagger: 0.11, delay: 0.1 }),
            })
          }
          gsap.from(q("[data-hero-rise]"), {
            y: 26,
            opacity: 0,
            duration: 0.9,
            ease: "power3.out",
            stagger: 0.1,
            delay: 0.45,
          })

          if (desktop) {
            gsap.to(q("[data-hero-parallax]"), {
              yPercent: 14,
              ease: "none",
              scrollTrigger: { trigger: q("[data-hero]")[0], start: "top top", end: "bottom top", scrub: true },
            })
          }

          // 2. O momento: o que você conta vira letra, linha a linha, preso à rolagem.
          const story = q("[data-story]")[0]
          if (story) {
            const lines = q("[data-lyric-line]")
            const tl = gsap.timeline({
              defaults: { ease: "none" },
              scrollTrigger: desktop
                ? { trigger: story, start: "top top", end: "+=1100", pin: true, scrub: 0.6, anticipatePin: 1 }
                : { trigger: story, start: "top 70%", end: "bottom 65%", scrub: 0.6 },
            })
            tl.from(q("[data-bubble]"), { x: desktop ? -60 : 40, y: 18, rotate: -3, stagger: 0.25, duration: 0.6 })
              .from(q("[data-lyric-card]"), { rotate: 5, y: 50, scale: 0.94, duration: 0.8 }, "<0.2")
              .to(q("[data-bubble]"), { x: desktop ? 50 : 0, scale: 0.94, opacity: 0.7, stagger: 0.2, duration: 0.6 })
              .from(lines, { opacity: 0.12, x: -18, stagger: 0.35, duration: 0.5 }, "<")
              .from(q("[data-lyric-title]"), { opacity: 0.2, duration: 0.3 }, "<")
              .to({}, { duration: 0.4 })
          }

          // 3. Presente sendo aberto: tampas se afastam e o celular sobe.
          const gift = q("[data-gift]")[0]
          if (gift) {
            const tl = gsap.timeline({
              defaults: { ease: "none" },
              scrollTrigger: { trigger: gift, start: "top 85%", end: "center 45%", scrub: 0.8 },
            })
            // estado final = o que está no HTML; aqui só se parte da caixa fechada
            tl.from(q("[data-lid-left]"), { xPercent: 52, rotate: 0, y: -40 }, 0)
              .from(q("[data-lid-right]"), { xPercent: -52, rotate: 0, y: -40 }, 0)
              .from(q("[data-phone]"), { y: 170, rotate: -5, scale: 0.86 }, 0)
              .from(q("[data-glow]"), { scale: 0.35 }, 0)
          }

          // 4. Passos: o traço se desenha.
          const steps = q("[data-steps]")[0]
          if (steps) {
            gsap.from(q("[data-steps-line]"), {
              scaleX: 0,
              transformOrigin: "left center",
              ease: "none",
              scrollTrigger: { trigger: steps, start: "top 80%", end: "center 55%", scrub: 0.5 },
            })
          }

          // 5. Preço: o número cresce ao entrar.
          const price = q("[data-price]")[0]
          if (price) {
            gsap.from(price, {
              scale: 0.86,
              transformOrigin: "left bottom",
              ease: "none",
              scrollTrigger: { trigger: price, start: "top 95%", end: "top 55%", scrub: 0.5 },
            })
          }

          // 6. Vitrine de ocasiões (Home): os cartões sobem em cascata, presos à rolagem.
          const tiles = q("[data-tile]")
          if (tiles.length) {
            gsap.from(tiles, {
              y: 70,
              scale: 0.94,
              ease: "none",
              stagger: 0.08,
              scrollTrigger: { trigger: q("[data-tiles]")[0] ?? tiles[0], start: "top 90%", end: "top 30%", scrub: 0.6 },
            })
          }
        },
      )

      // As fontes mudam a altura das linhas; recalcula quando chegam.
      document.fonts?.ready.then(() => ScrollTrigger.refresh())
    },
    { scope, dependencies: [key], revertOnUpdate: true },
  )
}
