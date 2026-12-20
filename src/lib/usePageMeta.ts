import { useEffect } from "react"

// Define título, descrição e canonical da página enquanto ela está montada e
// restaura os valores do index.html ao sair (o app é uma SPA).
export function usePageMeta({ title, description, path }: { title: string; description: string; path: string }) {
  useEffect(() => {
    const prevTitle = document.title
    document.title = title

    const desc = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    const prevDesc = desc?.content
    if (desc) desc.content = description

    const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
    const prevCanonical = canonical?.href
    if (canonical) canonical.href = `https://umamusica.vercel.app${path}`

    return () => {
      document.title = prevTitle
      if (desc && prevDesc !== undefined) desc.content = prevDesc
      if (canonical && prevCanonical !== undefined) canonical.href = prevCanonical
    }
  }, [title, description, path])
}
