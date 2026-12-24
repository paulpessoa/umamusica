/** Origem da primeira visita (?utm_source / ?utm_campaign), enviada no cadastro. */
export const UTM_KEY = "umamusica_utm"

export interface Utm {
  utmSource?: string
  utmCampaign?: string
}

/** A primeira origem vence: uma visita posterior não troca o que já foi guardado. */
export function saveUtmFromUrl(search: string) {
  const params = new URLSearchParams(search)
  const utmSource = params.get("utm_source")?.trim()
  const utmCampaign = params.get("utm_campaign")?.trim()
  if (!utmSource && !utmCampaign) return
  try {
    if (!localStorage.getItem(UTM_KEY)) {
      localStorage.setItem(UTM_KEY, JSON.stringify({ utmSource, utmCampaign }))
    }
  } catch {
    // navegador sem armazenamento: a página abre normalmente, só sem a origem
  }
}

export function readUtm(): Utm {
  try {
    return JSON.parse(localStorage.getItem(UTM_KEY) || "{}")
  } catch {
    return {}
  }
}
