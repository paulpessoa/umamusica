// Barra contas novas criadas com apelido de e-mail ou caixa temporária, para
// proteger a música grátis por indicação (cada uma custa áudio de verdade).
// Vale só para cadastro: quem já tem conta continua entrando normalmente.

// Serviços de e-mail temporário mais comuns. Subdomínios também são barrados.
// Esses serviços trocam de domínio com frequência: acrescente os que aparecerem.
const DISPOSABLE_DOMAINS = new Set([
  "mohmail.com", "mohmail.in", "mohmail.tech", "mailinator.com", "guerrillamail.com",
  "guerrillamail.net", "guerrillamail.org", "guerrillamail.info", "guerrillamailblock.com",
  "sharklasers.com", "grr.la", "10minutemail.com", "10minutemail.net", "10mail.org",
  "temp-mail.org", "temp-mail.io", "tempmail.com", "tempmail.net", "tempmail.plus",
  "tempmailo.com", "tempail.com", "tempr.email", "yopmail.com", "yopmail.fr", "yopmail.net",
  "trashmail.com", "trashmail.net", "getnada.com", "nada.email", "dispostable.com",
  "maildrop.cc", "emailondeck.com", "fakeinbox.com", "fakemail.net", "throwawaymail.com",
  "mintemail.com", "mytemp.email", "moakt.com", "tmail.ws", "tmpmail.org", "tmpmail.net",
  "1secmail.com", "1secmail.net", "1secmail.org", "mail.tm", "inboxkitten.com",
  "spamgourmet.com", "mailnesia.com", "mailcatch.com", "burnermail.io", "emailfake.com",
  "generator.email", "luxusmail.org", "discard.email", "spambox.us", "mailsac.com",
  "harakirimail.com", "mail7.io", "minuteinbox.com", "emailtemporario.com.br", "tempemail.com",
])

const GMAIL = new Set(["gmail.com", "googlemail.com"])

function split(email: string): [string, string] {
  const clean = email.toLowerCase().trim()
  const at = clean.lastIndexOf("@")
  return at < 0 ? [clean, ""] : [clean.slice(0, at), clean.slice(at + 1).replace(/\.+$/, "")]
}

// Forma única do endereço: sem "+apelido" e, no Gmail, sem pontos.
export function canonicalEmail(email: string): string {
  const [local, domain] = split(email)
  const base = local.split("+")[0]
  return GMAIL.has(domain) ? `${base.replace(/\./g, "")}@gmail.com` : `${base}@${domain}`
}

function isDisposable(domain: string): boolean {
  const parts = domain.split(".")
  return parts.some((_, i) => i < parts.length - 1 && DISPOSABLE_DOMAINS.has(parts.slice(i).join(".")))
}

// Motivo para recusar um cadastro novo, ou null se o endereço serve.
export function blockedSignupReason(email: string): string | null {
  const [local, domain] = split(email)
  if (!local || !domain.includes(".") || /\s/.test(local + domain)) return "Email inválido"
  if (local.includes("+")) return 'Use o seu e-mail principal, sem o sinal "+".'
  if (isDisposable(domain)) return "E-mails temporários não são aceitos. Use o seu e-mail principal."
  return null
}

// Para achar uma conta Gmail já existente escrita com outros pontos:
// "joaosilva" vira o padrão "j%o%a%o%...%@gmail.com" (confirme com canonicalEmail).
export function gmailLookupPattern(email: string): string | null {
  const [local, domain] = split(email)
  if (!GMAIL.has(domain)) return null
  const chars = local.split("+")[0].replace(/\./g, "").split("")
  return chars.map((c) => c.replace(/[\\%_]/g, "\\$&")).join("%") + "%@gmail.com"
}
