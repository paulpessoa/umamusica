// Templates de e-mail do 1Música, no mesmo visual da Home e das páginas por
// ocasião: fundo creme, título grande, coral e botão pílula.
// Regras de e-mail: tabelas, CSS inline, foto em JPG com URL absoluta. O <style>
// do <head> é só reforço; tudo precisa funcionar sem ele.

// Imagens e links fixos apontam para o domínio canônico (ver index.html).
const SITE = "https://umamusica.vercel.app"

const CREAM = "#FBF1EA"
const INK = "#111827"
const BODY = "#4B3B36"
const CORAL = "#FF5A5F"
const LINE = "#F1E4DE"
const SANS = "Inter,'Segoe UI',Helvetica,Arial,sans-serif"
const DISPLAY = "'Bricolage Grotesque','Segoe UI',Helvetica,Arial,sans-serif"

export function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

const table = (inner: string, attrs = "") =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" ${attrs}>${inner}</table>`

const title = (text: string) =>
  `<h1 style="margin:0 0 12px;font-family:${DISPLAY};font-size:34px;line-height:1.05;letter-spacing:-1.2px;font-weight:700;color:${INK};">${text}</h1>`

const paragraph = (html: string, extra = "") =>
  `<p style="margin:0 0 14px;font-family:${SANS};font-size:16px;line-height:1.55;color:${BODY};${extra}">${html}</p>`

const small = (html: string) => paragraph(html, "font-size:13px;line-height:1.5;")

// Botão que continua sendo botão no Outlook: a cor fica na célula.
const button = (href: string, label: string) =>
  `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:10px auto 22px;"><tr>
    <td align="center" bgcolor="${CORAL}" style="border-radius:999px;background:${CORAL};">
      <a href="${escapeHtml(href)}" style="display:inline-block;padding:16px 32px;font-family:${SANS};font-size:16px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:999px;">${label}</a>
    </td>
  </tr></table>`

const textLink = (href: string, label: string) =>
  `<a href="${escapeHtml(href)}" style="color:${INK};font-weight:600;text-decoration:underline;">${label}</a>`

interface Photo {
  file: string
  alt: string
}

function layout(params: {
  subject: string
  preheader: string
  content: string
  photo?: Photo
  footer?: string
}): string {
  const photo = params.photo
    ? `<tr><td bgcolor="#3B2A22" style="background:#3B2A22;font-size:0;line-height:0;">
        <img src="${SITE}/assets/email/${params.photo.file}" alt="${escapeHtml(params.photo.alt)}" width="600" height="340" style="display:block;width:100%;max-width:600px;height:auto;border:0;font-family:${SANS};font-size:13px;line-height:1.4;color:#ffffff;" />
      </td></tr>`
    : ""

  return `<!doctype html>
<html lang="pt-BR" dir="ltr">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="color-scheme" content="light" />
<meta name="supported-color-schemes" content="light" />
<title>${escapeHtml(params.subject)}</title>
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,700&amp;display=swap" rel="stylesheet" />
<style>
  body { margin:0; padding:0; }
  pre { white-space:pre-wrap; word-break:break-word; }
  code { word-break:break-all; }
  @media (max-width:480px) { .pad { padding-left:22px !important; padding-right:22px !important; } }
</style>
</head>
<body style="margin:0;padding:0;background:${CREAM};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;color:${CREAM};">${escapeHtml(params.preheader)}</div>
${table(
  `<tr><td align="center" style="padding:24px 12px;">
    <!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
    <div style="max-width:600px;margin:0 auto;text-align:left;">
      ${table(
        `<tr><td style="padding:0 6px 16px;">
          <a href="${SITE}" style="text-decoration:none;font-family:${DISPLAY};font-size:20px;font-weight:700;letter-spacing:-0.5px;color:${INK};"><img src="${SITE}/icon-192.png" alt="" width="30" height="30" style="vertical-align:middle;border:0;margin-right:8px;" />1Música</a>
        </td></tr>`,
      )}
      ${table(
        `${photo}<tr><td class="pad" style="padding:34px 36px 30px;">${params.content}</td></tr>`,
        `bgcolor="#ffffff" style="background:#ffffff;border-radius:24px;overflow:hidden;border:1px solid ${LINE};"`,
      )}
      ${params.footer ?? customerFooter()}
    </div>
    <!--[if mso]></td></tr></table><![endif]-->
  </td></tr>`,
  `bgcolor="${CREAM}" style="background:${CREAM};"`,
)}
</body>
</html>`
}

function customerFooter(): string {
  const link = (path: string, label: string) =>
    `<a href="${SITE}${path}" style="color:${BODY};text-decoration:underline;">${label}</a>`
  return table(
    `<tr><td align="center" style="padding:20px 16px 0;font-family:${SANS};font-size:12px;line-height:1.7;color:${BODY};">
      Transformando memórias e sentimentos em músicas exclusivas.<br />
      ${link("/faq", "Perguntas frequentes")} &nbsp;·&nbsp; ${link("/termos", "Termos de Uso")} &nbsp;·&nbsp; ${link("/privacidade", "Privacidade")}
    </td></tr>`,
  )
}

export function otpEmail(params: { code: string; magicLink: string }): string {
  const code = escapeHtml(params.code)
  return layout({
    subject: "Código de verificação",
    preheader: `Seu código é ${params.code}. Vale por 5 minutos.`,
    content: `<div style="text-align:center;">
      ${title("Seu código de entrada")}
      ${paragraph("Digite o código na tela de login:")}
      ${table(
        `<tr><td align="center" bgcolor="${CREAM}" style="background:${CREAM};border-radius:18px;padding:22px 8px;">
          <span style="font-family:'JetBrains Mono',Consolas,monospace;font-size:38px;font-weight:700;letter-spacing:8px;color:${INK};user-select:all;-webkit-user-select:all;">${code}</span>
        </td></tr>`,
        `style="margin:6px 0 14px;"`,
      )}
      ${button(params.magicLink, "Entrar na minha conta")}
      ${small("Este código expira em 5 minutos.<br />Se você não pediu o código, ignore este e-mail.")}
    </div>`,
  })
}

export function songReadyEmail(params: {
  songTitle: string
  style: string
  artistName: string
  listenUrl: string
  downloadUrl: string
  /** O MP3 vai anexado neste mesmo e-mail. */
  attached: boolean
}): string {
  const songTitle = escapeHtml(params.songTitle)
  return layout({
    subject: `Sua música "${params.songTitle}" está pronta!`,
    preheader: "É só dar o play e mandar para quem você ama.",
    photo: { file: "musica-pronta.jpg", alt: "Fones vermelhos, cartas e flores secas sobre uma mesa de madeira" },
    content: `<div style="text-align:center;">
      ${title("Sua música ficou pronta")}
      ${paragraph("Dê o play e veja como a sua história soou.")}
      ${table(
        `<tr><td align="center" bgcolor="${INK}" style="background:${INK};border-radius:20px;padding:24px 20px;">
          <div style="font-family:${DISPLAY};font-size:23px;line-height:1.2;font-weight:700;color:#ffffff;word-break:break-word;">${songTitle}</div>
          <div style="margin-top:8px;font-family:${SANS};font-size:13px;line-height:1.5;color:#D1D5DB;">Estilo: ${escapeHtml(params.style)} · Por: ${escapeHtml(params.artistName)}</div>
        </td></tr>`,
        `style="margin:8px 0 14px;"`,
      )}
      ${button(params.listenUrl, "Ouvir e baixar música")}
      ${params.attached ? small("O MP3 está anexado neste e-mail: salve no celular e mande para quem quiser.") : ""}
      ${small(textLink(params.downloadUrl, "Baixar o MP3 direto"))}
    </div>`,
  })
}

export function referralRewardEmail(params: { message: string }): string {
  return layout({
    subject: "Você ganhou 1 música grátis!",
    preheader: "O saldo já está na sua conta.",
    photo: { file: "amizade.jpg", alt: "Três canecas, pulseiras de fio e fones vermelhos sobre a mesa" },
    content: `<div style="text-align:center;">
      ${title("Você ganhou 1 música grátis")}
      ${paragraph(escapeHtml(params.message))}
      ${paragraph("O saldo já está disponível na sua conta.")}
      ${button(`${SITE}/login`, "Criar minha música")}
    </div>`,
  })
}

export function generationFailedEmail(params: { refunded: boolean; ticket: string }): string {
  const ticket = escapeHtml(params.ticket)
  const outcome = params.refunded
    ? `Para sua total segurança e conforme prometido, <strong>um estorno integral do valor pago já foi processado automaticamente</strong> de volta para a sua conta Pix no Mercado Pago. O valor deve constar na sua conta em alguns minutos (Ticket: ${ticket}).`
    : `Como este pedido foi iniciado de forma gratuita (via cupom ou testes), nenhuma cobrança foi realizada e sua compra foi cancelada com sucesso (Ticket: ${ticket}).`
  return layout({
    subject: params.refunded
      ? "Estorno efetuado: falha na geração da sua música"
      : "Pedido cancelado: falha na geração da sua música",
    preheader: params.refunded
      ? "Não conseguimos gerar a música. O valor pago volta para você."
      : "Não conseguimos gerar a música. Nada foi cobrado.",
    content: `
      ${title("Não conseguimos criar sua música")}
      ${paragraph("Pedimos desculpas. Uma instabilidade temporária no nosso motor de composição de inteligência artificial impediu a criação da sua canção.")}
      ${paragraph(outcome)}
      ${paragraph(`Se tiver qualquer dúvida, responda este e-mail ou escreva para ${textLink("mailto:contato@qisites.com.br", "contato@qisites.com.br")}.`)}
    `,
  })
}

/** Alerta interno. `bodyHtml` já vem pronto: quem chama escapa os valores. */
export function adminAlertEmail(params: {
  subject: string
  alertHeader: string
  alertColor?: string
  bodyHtml: string
}): string {
  const color = escapeHtml(params.alertColor || "#dd4b39")
  return layout({
    subject: params.subject,
    preheader: params.alertHeader,
    footer: small("E-mail automático da central de alertas do 1Música.").replace(
      "margin:0 0 14px;",
      "margin:20px 0 0;text-align:center;",
    ),
    content: `
      ${table(
        `<tr><td bgcolor="${CREAM}" style="background:${CREAM};border-left:6px solid ${color};border-radius:8px;padding:14px 16px;font-family:${SANS};font-size:15px;line-height:1.4;font-weight:700;color:${INK};">${escapeHtml(params.alertHeader)}</td></tr>`,
        `style="margin:0 0 20px;"`,
      )}
      <div style="font-family:${SANS};font-size:14px;line-height:1.55;color:${BODY};word-break:break-word;">${params.bodyHtml}</div>
    `,
  })
}
