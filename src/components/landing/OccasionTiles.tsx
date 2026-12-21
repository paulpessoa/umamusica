import React, { useState } from "react"
import { Link } from "react-router-dom"
import { ArrowUpRight } from "lucide-react"
import { occasions } from "../../data/occasions"
import { FEATURED } from "../../data/featured"
import { focusRing } from "./CtaLink"

// Ordem e nome curto de cada ocasião na vitrine. Só aparece o que existe em occasions.ts.
const TILES: { key: string; name: string; layout: string }[] = [
  { key: "mae", name: "Mãe", layout: "col-span-2 aspect-[16/11] lg:aspect-auto lg:row-span-2" },
  { key: "pai", name: "Pai", layout: "aspect-[4/5] lg:aspect-auto" },
  { key: "namorados", name: "Namorados", layout: "aspect-[4/5] lg:aspect-auto" },
  { key: "aniversario", name: "Aniversário", layout: "aspect-[4/5] lg:aspect-auto" },
  { key: "natal", name: "Natal", layout: "aspect-[4/5] lg:aspect-auto" },
  { key: "casamento", name: "Casamento", layout: "aspect-[4/5] lg:aspect-auto lg:col-span-2" },
  { key: "formatura", name: "Formatura", layout: "aspect-[4/5] lg:aspect-auto" },
  { key: "ano-novo", name: "Ano Novo", layout: "aspect-[4/5] lg:aspect-auto" },
  { key: "bebe", name: "Bebê", layout: "aspect-[4/5] lg:aspect-auto" },
  { key: "avos", name: "Avós", layout: "aspect-[4/5] lg:aspect-auto" },
  { key: "amizade", name: "Amizade", layout: "aspect-[4/5] lg:aspect-auto" },
  { key: "criancas", name: "Crianças", layout: "col-span-2 aspect-[16/9] lg:aspect-auto lg:col-span-1" },
]

function Tile({ path, src, name, layout }: { path: string; src: string; name: string; layout: string }) {
  const [photoOk, setPhotoOk] = useState(true)
  return (
    <li data-tile className={`relative ${layout}`}>
      <Link
        to={path}
        className={`group absolute inset-0 overflow-hidden rounded-[26px] bg-gradient-to-br from-[#FFE4E1] to-[#FFC9C6] ${focusRing}`}
      >
        {photoOk ? (
          <img
            src={src}
            alt=""
            loading="lazy"
            onError={() => setPhotoOk(false)}
            className="absolute inset-0 h-full w-full object-cover object-[72%_center] transition-transform duration-700 ease-out motion-safe:group-hover:scale-[1.06]"
          />
        ) : (
          // sem foto: o disco da marca no lugar
          <div aria-hidden="true" className="vinyl absolute -right-[22%] -top-[12%] aspect-square w-[85%] rounded-full opacity-90" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#111827]/75 via-[#111827]/10 to-transparent" />
        <span className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-2 lg:inset-x-6 lg:bottom-5">
          <span className="font-display text-[1.35rem] font-bold leading-none tracking-[-0.03em] text-white lg:text-[1.8rem]">
            {name}
          </span>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#111827] transition-colors group-hover:bg-[#FF5A5F] group-hover:text-white">
            <ArrowUpRight className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
          </span>
        </span>
      </Link>
    </li>
  )
}

// Vitrine de ocasiões em mosaico: cada cartão leva à landing da ocasião.
export default function OccasionTiles() {
  // a campanha em destaque vem primeiro e fica com o cartão grande
  const big = TILES[0].layout
  const ordered = FEATURED
    ? [...TILES].sort((a, b) => Number(b.key === FEATURED) - Number(a.key === FEATURED))
    : TILES
  const items = ordered
    .filter((t) => occasions[t.key])
    .map((t) => {
      if (t.key === FEATURED) return { ...t, layout: big }
      if (FEATURED && t.layout === big) return { ...t, layout: "aspect-[4/5] lg:aspect-auto" }
      return t
    })
  return (
    <section aria-labelledby="ocasioes" className="mx-auto max-w-6xl px-5 py-20 lg:px-8 lg:py-28">
      <h2
        id="ocasioes"
        className="font-display text-[2.2rem] font-bold leading-none tracking-[-0.04em] text-[#111827] lg:text-[3.4rem]"
      >
        Para cada momento
      </h2>
      <ul data-tiles className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:mt-14 lg:auto-rows-[230px] lg:grid-cols-4">
        {items.map((t) => {
          const o = occasions[t.key]
          return <Tile key={t.key} path={o.path} src={o.hero.src} name={t.name} layout={t.layout} />
        })}
      </ul>
    </section>
  )
}
