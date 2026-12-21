// Gera dist/<rota>/index.html para cada ocasião, com título, descrição, imagem e
// canonical próprios. WhatsApp, Instagram e Facebook não rodam JavaScript, então
// a prévia do link precisa dessas tags já no HTML.
import fs from "node:fs"
import path from "node:path"
import type { Plugin } from "vite"
import { occasions } from "../src/data/occasions"

const SITE = "https://umamusica.vercel.app"
const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;")

function setMeta(html: string, attr: "name" | "property", key: string, value: string) {
  const re = new RegExp(`(<meta\\s+${attr}="${key}"\\s+content=")[^"]*(")`)
  if (!re.test(html)) throw new Error(`index.html sem a tag ${attr}="${key}"`)
  return html.replace(re, (_, a, b) => a + escape(value) + b)
}

export function occasionMeta(): Plugin {
  let outDir = "dist"
  return {
    name: "occasion-meta",
    apply: "build",
    configResolved(c) {
      outDir = path.resolve(c.root, c.build.outDir)
    },
    closeBundle() {
      const base = fs.readFileSync(path.join(outDir, "index.html"), "utf8")
      for (const o of Object.values(occasions)) {
        const url = SITE + o.path
        const image = `${SITE}/assets/occasions/og-${o.slug}.jpg`
        let html = base
          .replace(/<title>[^<]*<\/title>/, `<title>${escape(o.title)}</title>`)
          .replace(/(<link rel="canonical" href=")[^"]*(")/, `$1${url}$2`)
        html = setMeta(html, "name", "description", o.description)
        html = setMeta(html, "property", "og:url", url)
        html = setMeta(html, "property", "og:title", o.title)
        html = setMeta(html, "property", "og:description", o.description)
        html = setMeta(html, "property", "og:image", image)
        html = setMeta(html, "name", "twitter:url", url)
        html = setMeta(html, "name", "twitter:title", o.title)
        html = setMeta(html, "name", "twitter:description", o.description)
        html = setMeta(html, "name", "twitter:image", image)
        html = html.replace(/<noscript>[\s\S]*?<\/noscript>/, `<noscript>\n    <h1>${escape(o.h1)}</h1>\n    <p>${escape(o.description)}</p>\n  </noscript>`)
        const dir = path.join(outDir, o.path)
        fs.mkdirSync(dir, { recursive: true })
        fs.writeFileSync(path.join(dir, "index.html"), html)
      }
    },
  }
}
