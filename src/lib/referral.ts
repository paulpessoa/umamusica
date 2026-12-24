/** Lido pelo Login: o convite vale mesmo se a pessoa navegar antes de criar a conta. */
export const REFERRAL_KEY = "umamusica_ref"

/** Guarda o ?ref= do link compartilhado. Sem código na URL, não mexe no convite já guardado. */
export function saveReferralFromUrl(search: string) {
  const code = new URLSearchParams(search).get("ref")?.trim()
  if (!code) return
  try {
    localStorage.setItem(REFERRAL_KEY, code)
  } catch {
    // navegador sem armazenamento: a página abre normalmente, só sem a indicação
  }
}
