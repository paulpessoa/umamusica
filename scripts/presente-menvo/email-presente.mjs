// E-mail de presente MENVO + 1Música. Mesmo padrão de umamusica/email-templates.ts:
// tabelas, CSS inline, imagem com URL absoluta; o <style> é só reforço.

const SITE = "https://umamusica.vercel.app"
const IMAGE_BASE = process.env.EMAIL_IMAGE_BASE || `${SITE}/assets/email`

const CREAM = "#FBF1EA"
const INK = "#111827"
const BODY = "#4B3B36"
const CORAL = "#FF5A5F"
const LINE = "#F1E4DE"
const SANS = "Inter,'Segoe UI',Helvetica,Arial,sans-serif"
const DISPLAY = "'Bricolage Grotesque','Segoe UI',Helvetica,Arial,sans-serif"
const MONO = "'JetBrains Mono',Consolas,Menlo,monospace"

export function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

const table = (inner, attrs = "") =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" ${attrs}>${inner}</table>`

const paragraph = (html, extra = "") =>
  `<p style="margin:0 0 14px;font-family:${SANS};font-size:16px;line-height:1.55;color:${BODY};${extra}">${html}</p>`

const heading = (text) =>
  `<h2 style="margin:26px 0 12px;font-family:${DISPLAY};font-size:22px;line-height:1.2;letter-spacing:-0.5px;font-weight:700;color:${INK};">${text}</h2>`

const button = (href, label) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:22px auto 20px;"><tr>
    <td align="center" bgcolor="${CORAL}" style="border-radius:999px;background:${CORAL};">
      <a href="${escapeHtml(href)}" style="display:inline-block;padding:16px 32px;font-family:${SANS};font-size:16px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:999px;">${label}</a>
    </td>
  </tr></table>`

const plural = (n, one, many) => (n === 1 ? one : many)

// O que muda conforme o papel. `n` = mentorias.
const PAPEL = {
  mentor: (n) => ({
    abertura: `Você realizou ${n} ${plural(n, "mentoria concluída", "mentorias concluídas")} na MENVO.`,
    regra: plural(n, "um cupom pela mentoria que você realizou", "um cupom para cada mentoria que você realizou"),
    motivo: "realizou mentorias na MENVO",
  }),
  mentorado: (n) => ({
    abertura: `Você agendou ${n} ${plural(n, "mentoria", "mentorias")} na MENVO em 2026.`,
    regra: plural(n, "um cupom pela mentoria que você agendou", "um cupom para cada mentoria que você agendou"),
    motivo: "agendou mentorias na MENVO em 2026",
  }),
  ambos: (n) => ({
    abertura: `Entre as mentorias que você realizou e as que agendou em 2026, foram ${n} na MENVO.`,
    regra: "um cupom para cada uma dessas mentorias",
    motivo: "realizou e agendou mentorias na MENVO",
  }),
}

// Até 6 códigos: uma coluna. Mais que isso: duas, se o código couber no celular.
function couponList(cupons) {
  const cols = cupons.length > 6 && Math.max(...cupons.map((c) => c.length)) <= 14 ? 2 : 1
  const size = cupons.length === 1 ? 24 : cols === 1 ? 18 : 14
  const cell = (code) =>
    code === undefined
      ? `<td width="50%" style="font-size:0;">&nbsp;</td>`
      : `<td align="center" width="${100 / cols}%" bgcolor="#ffffff" style="background:#ffffff;border:2px dashed ${CORAL};border-radius:12px;padding:${cols === 1 ? 14 : 11}px 4px;font-family:${MONO};font-size:${size}px;line-height:1.3;font-weight:700;color:${INK};word-break:break-all;-webkit-user-select:all;user-select:all;">${escapeHtml(code)}</td>`
  let rows = ""
  for (let i = 0; i < cupons.length; i += cols) {
    rows += `<tr>${Array.from({ length: cols }, (_, j) => cell(cupons[i + j])).join("")}</tr>`
  }
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="8" border="0" style="border-collapse:separate;border-spacing:8px;">${rows}</table>`
}

/**
 * @param {{nome?: string, papel: 'mentor'|'mentorado'|'ambos', cupons: string[], mentorias: number}} dados
 * @param {{imageBase?: string}} [opcoes] pasta pública das imagens, sem barra no fim (ou env EMAIL_IMAGE_BASE)
 * @returns {{subject: string, html: string, text: string}}
 */
export function renderEmail({ nome, papel, cupons, mentorias }, { imageBase = IMAGE_BASE } = {}) {
  if (!Object.hasOwn(PAPEL, papel)) throw new Error(`papel inválido: ${papel}`)
  if (!Array.isArray(cupons) || cupons.length === 0) throw new Error("cupons vazio")
  // O texto promete um cupom por mentoria: número diferente é erro de quem chamou.
  if (cupons.length !== mentorias) throw new Error(`${cupons.length} cupons para ${mentorias} mentorias`)

  const n = cupons.length
  const codes = cupons.map(String)
  const cleanName = String(nome ?? "").replace(/\s+/g, " ").trim()
  const { abertura, regra, motivo } = PAPEL[papel](n)

  const subject = `${cleanName ? `${cleanName}, um` : "Um"} presente da MENVO e do 1Música para você`
  const preheader = `${n} ${plural(n, "cupom", "cupons")} para criar música, com a nossa gratidão. Até 30 de janeiro.`
  const titulo = "Um presente de quem também acredita na conversa"
  const ola = cleanName ? `Oi, ${cleanName}.` : "Oi!"
  const gratidao =
    "Muita gratidão pelo seu compromisso e por acreditar no poder de transformação de uma conversa, de compartilhar conhecimento e de buscar o desconhecido, o novo, sem medo. É o que este tempo de fim de ano também nos motiva a fazer."
  const presente = `De coração, a MENVO, em parceria com o 1Música, compartilha com você este presente especial: ${regra}. Cada cupom vale uma música.`
  const listaTitulo = plural(n, "Seu cupom", `Seus ${n} cupons`)
  const validade = `${plural(n, "Expira", "Expiram")} em 30 de janeiro de 2027. ${plural(n, "É pessoal e intransferível", "São pessoais e intransferíveis")}.`
  const passos = [
    ["Acesse umamusica.vercel.app", "e entre com o mesmo e-mail em que recebeu esta mensagem."],
    ["Crie sua música no chat.", "Conte para quem ela é e a história que quer cantar."],
    ["Na tela de pagamento, informe o cupom", "em “Possui um Cupom de Presente?” e toque em “Aplicar”, sem pagar o Pix. A música é gerada em seguida."],
  ]
  const limite = "As músicas grátis têm um limite por dia. Se aparecer esse aviso, tente de novo no dia seguinte."
  const recebeu = `Você recebeu este e-mail porque ${motivo}.`

  const lado = (letra, marca) =>
    `<td width="50%" align="center" style="padding:0 6px 22px;font-family:${SANS};font-size:13px;line-height:1.4;color:${INK};">Lado ${letra}<br /><span style="font-family:${DISPLAY};font-size:22px;line-height:1.2;font-weight:700;letter-spacing:-0.5px;">${marca}</span></td>`

  const hero = `<tr><td bgcolor="${CORAL}" style="background:${CORAL};">
    <img src="${escapeHtml(imageBase)}/presente-dueto.gif" alt="Dois discos de vinil lado a lado, um com o símbolo da MENVO e outro com o do 1Música, ligados por uma onda de som" width="600" height="300" style="display:block;width:100%;max-width:600px;height:auto;border:0;font-family:${SANS};font-size:13px;line-height:1.4;color:${INK};" />
    ${table(`<tr>${lado("A", "MENVO")}${lado("B", "1Música")}</tr>`)}
  </td></tr>`

  const steps = table(
    passos
      .map(
        ([forte, resto], i) => `<tr>
        <td width="40" valign="top" style="padding:0 0 14px;font-family:${DISPLAY};font-size:26px;line-height:1;font-weight:700;color:${CORAL};">${i + 1}</td>
        <td valign="top" style="padding:0 0 14px;font-family:${SANS};font-size:16px;line-height:1.5;color:${BODY};"><strong style="color:${INK};">${
          i === 0 ? `Acesse <a href="${SITE}" style="color:${INK};text-decoration:underline;">umamusica.vercel.app</a>` : forte
        }</strong> ${resto}</td>
      </tr>`,
      )
      .join(""),
  )

  const link = (path, label) => `<a href="${SITE}${path}" style="color:${BODY};text-decoration:underline;">${label}</a>`

  const html = `<!doctype html>
<html lang="pt-BR" dir="ltr">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="light" />
<meta name="supported-color-schemes" content="light" />
<title>${escapeHtml(subject)}</title>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700&amp;display=swap" rel="stylesheet" />
<style>
  body { margin:0; padding:0; }
  @media (max-width:480px) { .pad { padding-left:22px !important; padding-right:22px !important; } }
</style>
</head>
<body style="margin:0;padding:0;background:${CREAM};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;color:${CREAM};">${escapeHtml(preheader)}</div>
${table(
  `<tr><td align="center" style="padding:24px 12px;">
    <!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
    <div style="max-width:600px;margin:0 auto;text-align:left;">
      ${table(
        `${hero}<tr><td class="pad" style="padding:34px 36px 26px;">
          <h1 style="margin:0 0 18px;font-family:${DISPLAY};font-size:34px;line-height:1.05;letter-spacing:-1.2px;font-weight:700;color:${INK};">${titulo}</h1>
          ${paragraph(escapeHtml(ola), "word-break:break-word;")}
          ${paragraph(`${abertura} ${gratidao}`)}
          ${paragraph(presente)}
          ${heading(listaTitulo)}
          ${table(
            `<tr><td bgcolor="${CREAM}" style="background:${CREAM};border-radius:18px;padding:8px;">
              ${couponList(codes)}
              ${paragraph(`<strong style="color:${INK};">${validade}</strong>`, "margin:6px 10px 10px;font-size:14px;text-align:center;")}
            </td></tr>`,
          )}
          ${heading(plural(n, "Como resgatar", "Como resgatar cada um"))}
          ${steps}
          ${button(SITE, "Criar minha música")}
          ${paragraph(limite, "margin:0;font-size:13px;line-height:1.5;text-align:center;")}
        </td></tr>`,
        `bgcolor="#ffffff" style="background:#ffffff;border-radius:24px;overflow:hidden;border:1px solid ${LINE};"`,
      )}
      ${table(
        `<tr><td align="center" style="padding:20px 16px 0;font-family:${SANS};font-size:12px;line-height:1.7;color:${BODY};">
          ${recebeu}<br />
          ${link("/faq", "Perguntas frequentes")} &nbsp;·&nbsp; ${link("/termos", "Termos de Uso")} &nbsp;·&nbsp; ${link("/privacidade", "Privacidade")}
        </td></tr>`,
      )}
    </div>
    <!--[if mso]></td></tr></table><![endif]-->
  </td></tr>`,
  `bgcolor="${CREAM}" style="background:${CREAM};"`,
)}
</body>
</html>`

  const text = [
    "MENVO + 1Música",
    titulo,
    ola,
    `${abertura} ${gratidao}`,
    presente,
    `${listaTitulo}:\n${codes.join("\n")}`,
    validade,
    `Como resgatar:\n${passos.map(([a, b], i) => `${i + 1}. ${a} ${b}`).join("\n")}`,
    SITE,
    limite,
    recebeu,
  ].join("\n\n")

  return { subject, html, text }
}
