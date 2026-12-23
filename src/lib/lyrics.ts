export interface Stanza {
  label: string | null
  lines: string[]
}

// A letra guarda marcações para o gerador ("[Verse 1: child voice, soft piano]").
// Na tela aparece só o nome da parte, em português; indicação de voz ou arranjo some.
const LABELS: [RegExp, string][] = [
  [/^pr[eé][\s-]*(chorus|refr)/i, "Pré-refrão"],
  [/^(final chorus|refr[aã]o final|[uú]ltimo refr)/i, "Refrão final"],
  [/^(chorus|refr[aã]o|coro\b)/i, "Refrão"],
  [/^(verse|verso|estrofe)/i, "Verso"],
  [/^(bridge|ponte)/i, "Ponte"],
  [/^intro/i, "Introdução"],
  [/^(outro|final|encerramento)/i, "Final"],
]

function sectionLabel(tag: string): string | null {
  const head = tag.split(/[:,;]/)[0].trim()
  if (head.length > 30) return null
  const found = LABELS.find(([re]) => re.test(head))
  if (!found) return null
  const number = found[1] === "Verso" ? head.match(/\d+/)?.[0] : undefined
  return number ? `${found[1]} ${number}` : found[1]
}

/** Só para exibição: não altera a letra salva. */
export function parseLyrics(raw: string): Stanza[] {
  const stanzas: Stanza[] = []
  let current: Stanza = { label: null, lines: [] }
  const close = () => {
    if (current.lines.length) stanzas.push(current)
    current = { label: null, lines: [] }
  }
  for (const rawLine of raw.replace(/\\n/g, "\n").split(/\r?\n/)) {
    const line = rawLine.trim()
    const tag = line.match(/^\[(.+)\]$/)
    if (tag) {
      const label = sectionLabel(tag[1])
      if (label) {
        close()
        current.label = label
      }
    } else if (line) current.lines.push(line)
    else if (current.lines.length) close()
  }
  close()
  return stanzas
}
