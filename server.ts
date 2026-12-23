// Server main entrypoint for 1Música platform
import { blockedSignupReason, canonicalEmail, gmailLookupPattern } from "./email-guard"
import express from "express"
import path from "path"
import fs from "fs"
import dotenv from "dotenv"
import { GoogleGenAI, Type } from "@google/genai"
import { createClient } from "@supabase/supabase-js"
import cors from "cors"
import crypto from "crypto"
import http from "http"
import { ChatMessage, Order, MusicStatus, SongMetadata, priceAt } from "./src/types.js"

// Load environment variables
dotenv.config()

// Prevent local system shell GOOGLE_API_KEY from overriding project GEMINI_API_KEY
if (process.env.GEMINI_API_KEY) {
  delete process.env.GOOGLE_API_KEY
}

const app = express()
const PORT = parseInt(process.env.PORT || "3000", 10)

// ─── CORS ─────────────────────────────────────────────────────
// Explicitly allow Vercel frontend, Railway app, and local development.
const allowedOrigins = [
  "https://umamusica.vercel.app",
  "https://umamusica-production.up.railway.app",
  "http://localhost:3000",
  "http://localhost:5173",
  process.env.FRONTEND_URL,
].filter(Boolean) as string[]

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (curl, Postman, server-to-server)
      if (!origin) return callback(null, true)
      if (
        allowedOrigins.includes(origin) ||
        origin.endsWith(".vercel.app") ||
        origin.endsWith(".up.railway.app")
      ) {
        return callback(null, true)
      }
      console.warn(`[CORS] Blocked request from origin: ${origin}`)
      callback(Object.assign(new Error(`CORS blocked: ${origin}`), { status: 403 }))
    },
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "x-admin-key"],
    credentials: true,
  })
)
// Respond to all OPTIONS preflight requests immediately
app.options("*", cors())

// ─── Body Parsers ─────────────────────────────────────────────
app.use(express.json({ limit: "1mb" }))
app.use(express.urlencoded({ extended: true }))

// ─── Brevo API Email Helper (No IP restrictions) ──────────────
async function sendEmailViaBrevo(params: {
  to: string
  subject: string
  htmlContent: string
  fromEmail?: string
  fromName?: string
}) {
  const apiKey = process.env.BREVO_API_KEY
  const fromEmail =
    params.fromEmail ||
    process.env.BREVO_SENDER_EMAIL ||
    "contato@qisites.com.br"
  const fromName = params.fromName || "1Música"

  if (!apiKey) {
    console.warn("[Brevo] API Key not configured. Email not sent.")
    return { success: false, error: "API Key missing" }
  }

  try {
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": apiKey,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        to: [{ email: params.to }],
        sender: { email: fromEmail, name: fromName },
        subject: params.subject,
        htmlContent: params.htmlContent
      })
    })

    if (!response.ok) {
      const errorBody = await response.text()
      console.error(
        `[Brevo] Email send failed (${response.status}):`,
        errorBody
      )
      return { success: false, error: errorBody }
    }

    const data = await response.json()
    console.log(`[Brevo] Email sent successfully to ${params.to}`)
    return { success: true, messageId: data.messageId }
  } catch (error: any) {
    console.error("[Brevo] Email send error:", error.message || error)
    return { success: false, error: error.message }
  }
}

// Shared footer template for all system emails
function getEmailFooterHtml() {
  return `
    <hr style="border: 0; border-top: 1px solid #eaeaea; margin: 24px 0;" />
    <p style="font-size: 12px; color: #666; text-align: center; font-style: italic; margin-bottom: 8px;">
      "Transformando memórias e sentimentos em músicas exclusivas."
    </p>
    <p style="font-size: 11px; color: #999; text-align: center; margin: 0; line-height: 1.5;">
      <a href="https://umamusica.vercel.app/termos" style="color: #FF5A5F; text-decoration: none; font-weight: 500;">Termos de Uso</a> &nbsp;•&nbsp;
      <a href="https://umamusica.vercel.app/faq" style="color: #FF5A5F; text-decoration: none; font-weight: 500;">FAQ</a> &nbsp;•&nbsp;
      <a href="https://qisites.com.br/privacidade" style="color: #FF5A5F; text-decoration: none; font-weight: 500;">Privacidade</a>
    </p>
  `
}

// Utility to remove emojis and special formatting
function removeEmojis(text: string): string {
  if (!text) return ""
  return text
    .replace(
      /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2700}-\u{27BF}\u{1F900}-\u{1F9FF}\u{1F018}-\u{1F2FE}\u{2600}-\u{26FF}\u{1F004}-\u{1F0CF}\u{1F300}-\u{1F5FF}\u{1F600}-\u{1F64F}\u{1F680}-\u{1F6FF}\u{1F900}-\u{1F9FF}\u{2600}-\u{27BF}]/gu,
      ""
    )
    .trim()
}

function isRealMercadoPagoPayment(paymentId?: string) {
  return !!paymentId && /^\d+$/.test(paymentId)
}

// "Um amigo, uma música": songs earned through referrals and videos (payment_id
// bonus_balance_*) are real Lyria songs, not the sandbox demo file — the
// free song IS the product while we grow. Set FREE_SONGS_REAL_AUDIO=false to
// fall back to the demo file if referral cost gets out of hand. Coupons and
// simulated payments stay on the demo file.
const FREE_SONGS_REAL_AUDIO =
  (process.env.FREE_SONGS_REAL_AUDIO ?? "true").toLowerCase() !== "false"

function shouldUseRealLyria(paymentId?: string) {
  if (isRealMercadoPagoPayment(paymentId)) return true
  return (
    FREE_SONGS_REAL_AUDIO &&
    (!!paymentId?.startsWith("bonus_balance_") ||
      !!paymentId?.startsWith("coupon_"))
  )
}

// Teto diário de músicas grátis com áudio real (cupom + saldo de indicação).
// O limite por indicador não segura contas em cadeia (cada conta nova indica
// mais três), então este é o freio de custo do app inteiro.
const FREE_SONGS_DAILY_CAP = parseInt(process.env.FREE_SONGS_DAILY_CAP || "30", 10)
const FREE_SONGS_CAP_MESSAGE =
  "As músicas grátis de hoje acabaram. Tente de novo amanhã ou pague com Pix."

async function freeSongCapReached(): Promise<boolean> {
  if (!FREE_SONGS_REAL_AUDIO) return false
  const startOfDay = new Date()
  startOfDay.setUTCHours(3, 0, 0, 0) // meia-noite em Brasília
  if (startOfDay.getTime() > Date.now()) startOfDay.setUTCDate(startOfDay.getUTCDate() - 1)
  const { count, error } = await supabase
    .from("orders")
    .select("id", { count: "exact", head: true })
    .or("payment_id.like.coupon_%,payment_id.like.bonus_balance_%")
    .gte("updated_at", startOfDay.toISOString())
  if (error) {
    console.error("[FreeSongs] Falha ao contar o teto diário:", error.message)
    return false
  }
  return (count ?? 0) >= FREE_SONGS_DAILY_CAP
}

// Generate a referral code that doesn't collide with an existing one.
// crypto.randomBytes is used instead of Math.random (higher entropy per
// char), and we still check + retry since a 6-char code has a real
// birthday-paradox collision chance once there are a few thousand users.
async function generateUniqueReferralCode(): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = crypto.randomBytes(6).toString("hex").toUpperCase().slice(0, 6)
    const { data: existing } = await supabase
      .from("users")
      .select("id")
      .eq("referral_code", code)
      .maybeSingle()
    if (!existing) return code
  }
  // Extremely unlikely fallback: a UUID slice is unique for all practical
  // purposes, at the cost of not being as easy to type/share.
  return crypto.randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase()
}

// Fetch an order and verify the caller owns it (by user_id, preferred, or
// legacy e-mail match), replacing the isOwner block copy-pasted across 8
// order routes. On any failure this already writes the response (404/403)
// and returns null — callers just check for that and `return`.
// Not used by the two routes that expose completed orders publicly before
// requiring auth (GET /api/orders/:id, GET /api/orders/:id/download) —
// those need the order fetched before deciding whether auth is required
// at all, which doesn't fit this shape.
async function loadOwnedOrder(
  res: express.Response,
  verified: { userId?: string | null; email: string },
  orderId: string,
  select: string = "*"
): Promise<any | null> {
  const { data: order, error } = await supabase
    .from("orders")
    .select(select)
    .eq("id", orderId)
    .single()

  if (error || !order) {
    res.status(404).json({ error: "Pedido não encontrado" })
    return null
  }

  const isOwner =
    ((order as any).user_id &&
      verified.userId &&
      (order as any).user_id === verified.userId) ||
    (order as any).email === verified.email.toLowerCase().trim()

  if (!isOwner) {
    res.status(403).json({ error: "Acesso proibido" })
    return null
  }

  return order
}

// Escape untrusted text before interpolating it into an HTML e-mail body
// (song titles come from the LLM, endpoints/messages can contain user
// input via query/body echoed back in error logs).
function escapeHtml(value: string): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

// Build optimized structured prompt from chat transcript
function buildStructuredPrompt(chatTranscript: ChatMessage[]): any {
  if (!chatTranscript || chatTranscript.length === 0) {
    return null
  }

  // Extract only user messages (skip AI prompts)
  const userMessages = chatTranscript
    .filter((m) => m.sender === "user")
    .map((m) => m.text?.trim() || "")
    .filter((t) => t.length > 0)

  if (userMessages.length === 0) {
    return null
  }

  // Try to extract structured information
  const firstChoice = userMessages[0] || ""
  const recipientName = userMessages[1] || ""
  const keyMemory = userMessages[2] || ""
  const additionalContext = userMessages.slice(3).join(" | ")

  // Detect topic from first choice
  let topic = "Música Personalizada"
  if (firstChoice.includes("romântica") || firstChoice.includes("💑")) {
    topic = "Homenagem romântica"
  } else if (firstChoice.includes("mãe") || firstChoice.includes("👩‍👦")) {
    topic = "Presente para a mãe"
  } else if (
    firstChoice.includes("Aniversário") ||
    firstChoice.includes("🎂")
  ) {
    topic = "Aniversário especial"
  } else if (firstChoice.includes("amigo") || firstChoice.includes("🤝")) {
    topic = "Agradecimento a amigo"
  } else if (firstChoice.includes("pai") || firstChoice.includes("👨")) {
    topic = "Música para o pai"
  } else if (firstChoice.includes("Formatura") || firstChoice.includes("🎓")) {
    topic = "Formatura / conquista"
  } else if (firstChoice.includes("bebê") || firstChoice.includes("👶")) {
    topic = "Nascimento de bebê / Boas-vindas"
  } else if (firstChoice.includes("trabalho") || firstChoice.includes("💼")) {
    topic = "Colega de trabalho / Despedida"
  } else if (firstChoice.includes("futebol") || firstChoice.includes("⚽")) {
    topic = "Paixão pelo time de futebol"
  } else if (firstChoice.includes("moto") || firstChoice.includes("🏍️")) {
    topic = "Clube de moto / Irmandade"
  } else if (firstChoice.includes("igreja") || firstChoice.includes("⛪")) {
    topic = "Amigos da igreja / Fé"
  }

  return {
    topic,
    recipientName,
    keyMemories: [keyMemory, additionalContext].filter((s) => s.length > 0),
    userResponses: userMessages,
    _format: "optimized_v1"
  }
}

// Robustly parse & normalize song metadata JSON returned by any AI provider.
// Groq does not honor responseSchema, so keys may vary in casing/spacing
// (e.g. "Artist Name", "Lyrics"). This maps them to our canonical shape.
function parseSongMetadata(rawText: string): SongMetadata | null {
  if (!rawText) return null
  let text = rawText.trim()

  // Strip markdown code fences if present (```json ... ```)
  text = text
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim()

  // If there's surrounding prose, extract the outermost JSON object
  if (!text.startsWith("{")) {
    const start = text.indexOf("{")
    const end = text.lastIndexOf("}")
    if (start !== -1 && end !== -1 && end > start) {
      text = text.slice(start, end + 1)
    }
  }

  let obj: any
  try {
    obj = JSON.parse(text)
  } catch {
    return null
  }
  if (!obj || typeof obj !== "object") return null

  // Case/space-insensitive key lookup
  const norm = (k: string) => k.toLowerCase().replace(/[\s_-]/g, "")
  const lookup: Record<string, any> = {}
  for (const key of Object.keys(obj)) {
    lookup[norm(key)] = obj[key]
  }
  const pick = (...names: string[]) => {
    for (const n of names) {
      const v = lookup[norm(n)]
      if (v !== undefined && v !== null && v !== "") return v
    }
    return undefined
  }

  const lyrics = pick("lyrics", "letra", "letras")
  if (!lyrics) return null

  let keyMemories = pick("keyMemories", "key memories", "memorias", "memories")
  if (typeof keyMemories === "string") keyMemories = [keyMemories]
  if (!Array.isArray(keyMemories)) keyMemories = []

  return {
    title: pick("title", "titulo") || "Minha Canção",
    artistName: pick("artistName", "artist name", "artista") || "DJ Virtual",
    style: pick("style", "estilo", "genero", "gênero") || "Pop",
    tempo: pick("tempo", "andamento") || "Média",
    vibe: pick("vibe", "tom", "clima") || "Emocionante",
    lyrics: String(lyrics),
    keyMemories,
    dedicatedTo: pick("dedicatedTo", "dedicated to", "dedicadoa", "para") || ""
  } as SongMetadata
}

// ─── Admin recipients ─────────────────────────────────────────
// Comes only from ADMIN_EMAILS (comma separated). With no value set there
// is no admin: alerts are skipped and session-based admin access is denied.
function getAdminEmails(): string[] {
  return (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
}

// ─── Admin alert e-mail (P2.5 observability) ──────────────────
// Small, generic wrapper around sendEmailViaBrevo shared by
// logErrorAndNotify (per-request errors, below) and the operational
// alerts fired from background jobs (reaper, failure-rate monitor) that
// have no `req` to log against.
async function sendAdminAlert(params: {
  subject: string
  alertHeader: string
  alertColor?: string
  bodyHtml: string
}): Promise<void> {
  const adminEmails = getAdminEmails()
  if (adminEmails.length === 0) {
    console.warn("[AdminAlert] ADMIN_EMAILS not configured. Alert not sent.")
    return
  }
  const htmlContent = `
    <div style="font-family: 'Segoe UI', sans-serif; max-width: 650px; margin: 0 auto; padding: 24px; border: 1px solid #eaeaea; border-radius: 12px; background: #ffffff;">
      <h2 style="color: #FF5A5F; text-align: center; margin-bottom: 20px;">1Música - Central de Alertas</h2>
      <div style="background: ${params.alertColor || "#dd4b39"}; color: white; padding: 16px; border-radius: 8px; font-weight: bold; margin-bottom: 20px;">
        ⚠️ ${params.alertHeader}
      </div>
      ${params.bodyHtml}
      <hr style="border: 0; border-top: 1px solid #eaeaea; margin: 24px 0;" />
      <p style="font-size: 11px; color: #999; text-align: center;">Este é um e-mail automático enviado pela Central de Logs do 1Música.</p>
    </div>
  `
  for (const adminEmail of adminEmails) {
    await sendEmailViaBrevo({ to: adminEmail, subject: params.subject, htmlContent })
  }
}

// Global logger and Brevo notifier
async function logErrorAndNotify(
  error: any,
  req: express.Request,
  errorType: "SAFETY_BLOCK" | "QUOTA_EXCEEDED" | "UNKNOWN",
  userEmail: string | null = null
): Promise<string> {
  const ticketId = crypto.randomUUID()
  const endpoint = `${req.method} ${req.originalUrl}`
  const errorMessage = error.message || String(error)
  const stackTrace = error.stack || ""
  const requestData = {
    error_type: errorType, // stored here because error_logs has no dedicated column
    headers: req.headers,
    body: req.body,
    query: req.query,
    params: req.params
  }

  console.error(
    `[Error Logged - Ticket: ${ticketId}] Endpoint: ${endpoint} | Type: ${errorType} | Msg: ${errorMessage}`
  )

  try {
    // 1. Insert into Supabase error_logs table.
    // NOTE: table has no `error_type` column, so we prefix it into the message
    // and also keep it inside request_data for filtering.
    const { error: insertErr } = await supabase.from("error_logs").insert({
      id: ticketId,
      endpoint,
      user_email: userEmail,
      request_data: requestData,
      error_message: `[${errorType}] ${errorMessage}`,
      stack_trace: stackTrace
    })
    if (insertErr) {
      console.error(
        `[Error Logged] Supabase insert error:`,
        insertErr.message || insertErr
      )
    }
  } catch (dbErr) {
    console.error(`[Error Logged] Failed to save error log in Supabase:`, dbErr)
  }

  // 2. Notify Admin via Brevo
  let subject = `[Ticket ${ticketId.substring(0, 8)}] Erro Crítico no Sistema`
  let alertHeader = "Erro Desconhecido"
  let alertColor = "#dd4b39"
  let actionText = "Verifique os logs no Supabase."

  if (errorType === "SAFETY_BLOCK") {
    subject = `[Ticket ${ticketId.substring(0, 8)}] URGENTE: Bloqueio de Filtro de Segurança (Lyria)`
    alertHeader = "Filtro de Segurança da Google (Lyria) Bloqueou a Geração"
    alertColor = "#ff9800"
    actionText = `O usuário <strong>${escapeHtml(userEmail || "desconhecido")}</strong> teve sua letra barrada pela política do Google. O sistema já liberou para que ele edite a letra sem custo adicional.`
  } else if (errorType === "QUOTA_EXCEEDED") {
    subject = `[Ticket ${ticketId.substring(0, 8)}] URGENTE: Cotas de IA Excedidas! Recarregue a Conta!`
    alertHeader = "Cota de Créditos ou Limite do Google/Gemini Atingido"
    alertColor = "#e91e63"
    actionText =
      "<strong>Atenção:</strong> Os limites da API do Google/Gemini foram atingidos. Recarregue a conta do Google Cloud Console o mais rápido possível para reprocessar os pedidos na fila."
  }

  await sendAdminAlert({
    subject,
    alertHeader,
    alertColor,
    bodyHtml: `
      <p><strong>ID do Ticket:</strong> <code style="background: #f5f5f5; padding: 2px 6px; border-radius: 4px;">${ticketId}</code></p>
      <p><strong>Endpoint:</strong> <code>${escapeHtml(endpoint)}</code></p>
      <p><strong>Usuário Afetado:</strong> ${escapeHtml(userEmail || "Não especificado")}</p>
      <p><strong>Mensagem do Erro:</strong> <pre style="background: #f9f9f9; padding: 12px; border-radius: 6px; font-family: monospace; font-size: 13px; border: 1px solid #e1e1e1; overflow-x: auto; white-space: pre-wrap;">${escapeHtml(errorMessage)}</pre></p>
      <p>${actionText}</p>
    `
  })

  return ticketId
}

// Cost per song — US$ 0,08 (Lyria 3 Pro) a R$ 5,68; revise se o dólar mudar.
const LYRIA_API_COST = parseFloat(process.env.LYRIA_API_COST || "0.46")

// Lightweight cost logger. Writes to the `cost_logs` table (non-fatal on error).
// Captures token usage from the chat/compose LLM calls and the flat API cost
// of each Lyria music generation so we can compute exact cost-per-song.
async function logCost(params: {
  orderId?: string | null
  email?: string | null
  stage: "chat" | "transcription" | "compose_lyrics" | "music_generation"
  provider?: string | null
  inputTokens?: number | null
  outputTokens?: number | null
  apiCost?: number | null
  model?: string | null
  notes?: string | null
  entryMode?: string | null
}) {
  try {
    await supabase.from("cost_logs").insert({
      order_id: params.orderId || null,
      email: params.email || null,
      stage: params.stage,
      provider: params.provider || null,
      input_tokens: params.inputTokens ?? null,
      output_tokens: params.outputTokens ?? null,
      api_cost: params.apiCost ?? null,
      model: params.model || null,
      notes: params.notes || null,
      entry_mode: params.entryMode || null,
      created_at: new Date().toISOString()
    })
  } catch (e: any) {
    console.error("[CostLog] Insert failed (non-fatal):", e?.message || e)
  }
}

// ============================================================
// AI DAILY COST RATE LIMIT (por usuário / dia — reset meia-noite Brasília)
// ============================================================

// Master switch + teto diário (controláveis por env var)
const RATE_LIMIT_ENABLED =
  (process.env.RATE_LIMIT_ENABLED || "true").toLowerCase() === "true"
const DAILY_AI_COST_LIMIT_BRL = parseFloat(
  process.env.DAILY_AI_COST_LIMIT_BRL || "0.30"
)
const USD_TO_BRL = parseFloat(process.env.USD_TO_BRL || "5.5")
const WHISPER_COST_PER_CALL_BRL = parseFloat(
  process.env.WHISPER_COST_PER_CALL_BRL || "0.001"
)

// Preços por 1.000.000 de tokens (USD)
const TOKEN_PRICES_USD = {
  groq: {
    input: parseFloat(process.env.GROQ_INPUT_COST_USD || "0.075"),
    output: parseFloat(process.env.GROQ_OUTPUT_COST_USD || "0.30")
  },
  gemini: {
    input: parseFloat(process.env.GEMINI_INPUT_COST_USD || "0.25"),
    output: parseFloat(process.env.GEMINI_OUTPUT_COST_USD || "1.50")
  },
  // modelos "pro" (letra e produção): bem mais caros por token
  geminiPro: {
    input: parseFloat(process.env.GEMINI_PRO_INPUT_COST_USD || "2.00"),
    output: parseFloat(process.env.GEMINI_PRO_OUTPUT_COST_USD || "12.00")
  }
}

// Converte tokens de uma chamada LLM em custo estimado em R$.
function tokensToBRL(
  provider: string | null | undefined,
  inputTokens: number | null | undefined,
  outputTokens: number | null | undefined,
  model?: string | null
): number {
  let p = (provider || "groq").toLowerCase()
  if (p === "gemini" && /pro/i.test(model || "")) p = "geminiPro"
  const prices =
    (TOKEN_PRICES_USD as any)[p] || TOKEN_PRICES_USD.groq
  const inTok = Number(inputTokens || 0)
  const outTok = Number(outputTokens || 0)
  const costUSD =
    (inTok / 1_000_000) * prices.input + (outTok / 1_000_000) * prices.output
  return costUSD * USD_TO_BRL
}

// Lê o custo de IA já acumulado hoje (R$) para um e-mail. 0 se não houver.
async function getTodayAICostBRL(email: string): Promise<number> {
  try {
    // usage_date é calculado no timezone America/Sao_Paulo pelo Postgres.
    // Aqui derivamos a mesma data no servidor para o filtro.
    const spDate = new Date().toLocaleDateString("en-CA", {
      timeZone: "America/Sao_Paulo"
    }) // formato YYYY-MM-DD
    const { data, error } = await supabase
      .from("ai_usage_daily")
      .select("cost_brl")
      .eq("email", email.toLowerCase().trim())
      .eq("usage_date", spDate)
      .maybeSingle()
    if (error) {
      console.error("[RateLimit] getTodayAICostBRL error:", error.message)
      return 0
    }
    return Number(data?.cost_brl || 0)
  } catch (e: any) {
    console.error("[RateLimit] getTodayAICostBRL failed:", e?.message || e)
    return 0
  }
}

// Soma custo de IA ao acumulado diário (atômico via RPC). Non-fatal.
async function addAICost(
  email: string | null | undefined,
  costBRL: number
): Promise<void> {
  if (!email || !(costBRL > 0)) return
  try {
    const { error } = await supabase.rpc("increment_ai_usage", {
      p_email: email.toLowerCase().trim(),
      p_cost: costBRL
    })
    if (error) {
      console.error("[RateLimit] addAICost RPC error:", error.message)
    }
  } catch (e: any) {
    console.error("[RateLimit] addAICost failed:", e?.message || e)
  }
}

// Registra o evento de bloqueio no banco e, se for o 1º do dia p/ este
// usuário, notifica o admin por e-mail (evita spam de alertas).
async function handleRateLimitHit(params: {
  email: string
  endpoint: string
  currentCostBRL: number
  limitBRL: number
}): Promise<void> {
  const { email, endpoint, currentCostBRL, limitBRL } = params
  let isFirstToday = false
  try {
    const { data, error } = await supabase.rpc("record_rate_limit_event", {
      p_email: email.toLowerCase().trim(),
      p_endpoint: endpoint,
      p_cost: currentCostBRL,
      p_limit: limitBRL
    })
    if (error) {
      console.error("[RateLimit] record event RPC error:", error.message)
    } else {
      isFirstToday = data === true
    }
  } catch (e: any) {
    console.error("[RateLimit] record event failed:", e?.message || e)
  }

  console.warn(
    `[RateLimit] Limite diário atingido | email=${email} | endpoint=${endpoint} | gasto=R$${currentCostBRL.toFixed(4)} | teto=R$${limitBRL.toFixed(4)} | primeiroHoje=${isFirstToday}`
  )

  // Só envia e-mail ao admin no primeiro bloqueio do dia deste usuário.
  if (!isFirstToday) return

  const adminEmails = getAdminEmails()

  const htmlContent = `
    <div style="font-family: 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #eaeaea; border-radius: 12px; background: #ffffff;">
      <h2 style="color: #FF5A5F; text-align: center; margin-bottom: 20px;">1Música - Alerta de Limite Diário</h2>
      <div style="background: #ff9800; color: white; padding: 16px; border-radius: 8px; font-weight: bold; margin-bottom: 20px;">
        ⚠️ Um usuário atingiu o teto diário de custo de IA
      </div>
      <p><strong>Usuário:</strong> ${email}</p>
      <p><strong>Endpoint:</strong> <code>${endpoint}</code></p>
      <p><strong>Gasto hoje:</strong> R$ ${currentCostBRL.toFixed(4)}</p>
      <p><strong>Teto configurado:</strong> R$ ${limitBRL.toFixed(4)}</p>
      <p style="color: #555; font-size: 13px;">O usuário foi bloqueado com uma mensagem amigável e orientado a finalizar a composição. Este alerta é enviado apenas uma vez por dia por usuário.</p>
      <hr style="border: 0; border-top: 1px solid #eaeaea; margin: 24px 0;" />
      <p style="font-size: 11px; color: #999; text-align: center;">E-mail automático da Central de Limites do 1Música.</p>
    </div>
  `

  for (const adminEmail of adminEmails) {
    await sendEmailViaBrevo({
      to: adminEmail,
      subject: "[1Música] Usuário atingiu o limite diário de IA",
      htmlContent
    })
  }
}

// Mensagem amigável exibida ao usuário quando o teto é atingido.
const RATE_LIMIT_USER_MESSAGE =
  'Você já usou bastante o compositor hoje! 🎵 Para manter o serviço rápido e gratuito para todos, o assistente descansa por hoje. Você pode voltar amanhã, ou já finalizar sua música com o que conversamos até aqui clicando em "Finalizar e Compor".'

// Removed duplicate 25mb express.json parser here

// Disable caching for all API responses
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store, no-cache, must-revalidate, private")
  next()
})

// Simple in-memory rate limiting to prevent email spam & API abuse
const requestLimits: Record<string, { count: number; resetAt: number }> = {}
// Em produção o Render fica atrás do Cloudflare, que sobrescreve este
// cabeçalho com o IP de quem chamou. Sem ele (local), vale o IP da conexão.
function clientIp(req: express.Request): string {
  return (
    (req.headers["cf-connecting-ip"] as string | undefined) ||
    req.ip ||
    "unknown"
  )
}

// `keyOf` diz o que está sendo contado; sem chave, a requisição passa.
function rateLimit(
  limit: number,
  windowMs: number,
  keyOf: (req: express.Request) => string | null
) {
  return (req: express.Request, res: express.Response, next: express.NextFunction) => {
    const key = keyOf(req)
    if (!key) return next()
    const now = Date.now()

    if (!requestLimits[key] || now > requestLimits[key].resetAt) {
      requestLimits[key] = { count: 1, resetAt: now + windowMs }
      return next()
    }

    requestLimits[key].count++
    if (requestLimits[key].count > limit) {
      return res.status(429).json({ error: "Muitas tentativas. Tente novamente mais tarde." })
    }

    return next()
  }
}

// Initialize Gemini SDK
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY || "",
  httpOptions: {
    headers: { "User-Agent": "aistudio-build" }
  }
})

// Initialize Supabase client (service role — server-only, NEVER expose to frontend)
const supabase = createClient(
  process.env.SUPABASE_URL || "",
  process.env.SUPABASE_SERVICE_ROLE_KEY || ""
)

// Returns the authenticated user (email + id) or null WITHOUT writing a
// response. Routes decide what to do when auth is missing (e.g. allow
// public access to completed songs shared via link).
async function authenticate(
  req: express.Request
): Promise<{ email: string; userId?: string } | null> {
  const authHeader = req.headers.authorization
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null
  }
  const token = authHeader.split(" ")[1]

  const { data: user, error } = await supabase
    .from("users")
    .select("email, status, id")
    .eq("session_token", token)
    .maybeSingle()

  if (error || !user || user.status !== "active") {
    return null
  }

  return { email: user.email, userId: user.id }
}

// Helper to verify session token (sends 401 on failure).
async function verifySession(
  req: express.Request,
  res: express.Response
): Promise<{ email: string; userId?: string } | null> {
  const verified = await authenticate(req)
  if (!verified) {
    res.status(401).json({
      error: "Sessão expirada ou inválida. Por favor, faça login novamente."
    })
  }
  return verified
}

// Middleware: exige login E aplica o teto diário de custo de IA.
// Usado nas rotas pré-pagamento (chat, voz). Anexa req.userEmail
// (e-mail verificado do token) para as rotas usarem com confiança.
async function enforceAICostLimit(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
): Promise<void> {
  // Sempre exige sessão válida (o chat deixou de ser anônimo).
  const verified = await verifySession(req, res)
  if (!verified) return // verifySession já respondeu 401

    ; (req as any).userEmail = verified.email
    ; (req as any).userId = verified.userId

  // Bypass total quando desligado por env (modo teste).
  if (!RATE_LIMIT_ENABLED) return next()

  const spent = await getTodayAICostBRL(verified.email)
  if (spent >= DAILY_AI_COST_LIMIT_BRL) {
    // Registra evento + notifica admin (1x/dia) sem bloquear a resposta.
    handleRateLimitHit({
      email: verified.email,
      endpoint: `${req.method} ${req.path}`,
      currentCostBRL: spent,
      limitBRL: DAILY_AI_COST_LIMIT_BRL
    }).catch((e) =>
      console.error("[RateLimit] handleRateLimitHit failed:", e?.message || e)
    )

    res.status(429).json({
      error: RATE_LIMIT_USER_MESSAGE,
      errorType: "RATE_LIMIT_DAILY"
    })
    return
  }

  return next()
}

// ============================================================
// AI PROVIDER CONFIG
// ============================================================

// ─── Provider order (provisional) ─────────────────────────────
// Gemini's prepaid credits are depleted, so Groq is the PRIMARY provider for now.
// Flip this back to false when Gemini billing is restored.
// Gemini é o principal; o Groq é reserva e só entra se houver GROQ_API_KEY.
const PREFER_GROQ = process.env.PREFER_GROQ === "true"

// ─── Google Gemini model (single, good cost-benefit) ─────────
// 2026-12: gemini-2.0-flash-lite foi desligado em 01/06/2026; o substituto
// oficial é gemini-3.1-flash-lite. GEMINI_CHAT_MODEL no ambiente sobrepõe,
// para a próxima descontinuação não exigir mudança de código.
const GEMINI_CHAT_MODEL = process.env.GEMINI_CHAT_MODEL || "gemini-3.1-flash-lite"

// A letra é o que o cliente lê e julga: vai num modelo melhor (uma vez por pedido).
const GEMINI_LYRICS_MODEL = process.env.GEMINI_LYRICS_MODEL || "gemini-3.1-pro-preview"
const GEMINI_VOICE_MODEL = process.env.GEMINI_VOICE_MODEL || "gemini-3.1-flash-lite"

// Nomes antigos ou inexistentes → modelo atual
const DEPRECATED_GEMINI_MODELS: Record<string, string> = {
  "gemini-1.5-flash": GEMINI_CHAT_MODEL,
  "gemini-1.5-pro": GEMINI_CHAT_MODEL,
  "gemini-2.0-flash": GEMINI_CHAT_MODEL,
  "gemini-2.0-flash-lite": GEMINI_CHAT_MODEL,
  "gemini-3.8-flash-lite": GEMINI_CHAT_MODEL
}

// ─── Groq model (single, best cost-benefit for chat) ─────────
// llama-3.1-8b-instant foi desligado pela Groq em 16/08/2026.
const GROQ_CHAT_MODEL = process.env.GROQ_CHAT_MODEL || "openai/gpt-oss-20b"

// Normalize: replace any deprecated/legacy model name with the current equivalent
function normalizeGeminiModel(model: string): string {
  return DEPRECATED_GEMINI_MODELS[model] ?? model
}

// ─── Groq call (OpenAI-compatible API) ───────────────────────
async function callGroq(params: {
  model?: string
  contents: any[]
  config?: any
  tools?: any
}): Promise<{
  text: string
  usage: { inputTokens: number | null; outputTokens: number | null }
  toolCalls?: any
  model: string
}> {
  const groqApiKey = process.env.GROQ_API_KEY
  if (!groqApiKey) throw new Error("GROQ_API_KEY not configured")

  // Convert Gemini-style contents → OpenAI messages
  const messages: any[] = []
  if (params.config?.systemInstruction) {
    messages.push({ role: "system", content: params.config.systemInstruction })
  }
  for (const c of params.contents) {
    // support plain-string contents (used by music generation)
    if (typeof c === "string") {
      messages.push({ role: "user", content: c })
      continue
    }
    const role = c.role === "model" ? "assistant" : "user"
    const text = c.parts?.map((p: any) => p.text || "").join("") || ""
    if (text) messages.push({ role, content: text })
  }

  const model = GROQ_CHAT_MODEL
  const body: any = {
    model,
    messages,
    temperature: params.config?.temperature ?? 0.8,
    max_tokens: 2048
  }
  // gpt-oss raciocina antes de responder; baixo esforço segura custo e latência
  if (model.startsWith("openai/gpt-oss")) body.reasoning_effort = "low"
  // If the caller asked for JSON, enable Groq's JSON mode
  if (params.config?.responseMimeType === "application/json") {
    body.response_format = { type: "json_object" }
  }
  // OpenAI-format function calling tools
  if (params.tools) {
    body.tools = params.tools
    body.tool_choice = "auto"
  }

  console.log(`[AI] Trying Groq model: ${model}...`)
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${groqApiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  })
  if (!res.ok) {
    const err = await res.text()
    throw new Error(`Groq ${model} error ${res.status}: ${err}`)
  }
  const data = await res.json()
  const text = data.choices?.[0]?.message?.content || ""
  console.log(`[AI] Groq model ${model} succeeded`)
  return {
    text,
    toolCalls: data.choices?.[0]?.message?.tool_calls ?? null,
    usage: {
      inputTokens: data.usage?.prompt_tokens ?? null,
      outputTokens: data.usage?.completion_tokens ?? null
    },
    model
  }
}

// ─── Single Gemini attempt ───────────────────────────────────
// No model name is accepted from the caller: there is a single supported
// Gemini model (GEMINI_CHAT_MODEL), so nothing can go hardcoded/stale here.
async function callGemini(params: {
  contents: any[]
  config?: any
  tools?: any
  model?: string
}) {
  const modelName = normalizeGeminiModel(params.model || GEMINI_CHAT_MODEL)
  console.log(`[AI] Trying Gemini model: ${modelName}...`)
  const result = await ai.models.generateContent({
    model: modelName,
    contents: params.contents,
    config: params.tools
      ? { ...params.config, tools: params.tools }
      : params.config
  })
  return {
    text: result.text || "",
    functionCalls: (result as any).functionCalls ?? null,
    usage: {
      inputTokens: result.usageMetadata?.promptTokenCount ?? null,
      outputTokens: result.usageMetadata?.candidatesTokenCount ?? null
    },
    model: modelName
  }
}

// ─── Main AI dispatcher ───────────────────────────────────────
// Provisional order: Groq first (Gemini credits depleted), Gemini as fallback.
// Flip PREFER_GROQ to false to restore Gemini-first when billing returns.
// Callers no longer pass a `model` — this always runs GROQ_CHAT_MODEL or
// GEMINI_CHAT_MODEL and reports back which one actually ran (`provider` +
// `model`), so logCost records the truth instead of a hardcoded guess.
async function generateContentWithFallback(params: {
  contents: any[]
  config?: any
  tools?: any
  openaiTools?: any
  model?: string
}) {
  const primary = PREFER_GROQ ? "groq" : "gemini"
  const run = async (p: "groq" | "gemini", model = params.model) => {
    const base =
      p === "groq"
        ? // cada provedor tem o seu formato de ferramenta e de nome de modelo
          await callGroq({ contents: params.contents, config: params.config, tools: params.openaiTools })
        : await callGemini({ ...params, model })
    return { ...base, provider: p }
  }

  let primaryError: any = null
  try {
    return await run(primary)
  } catch (error: any) {
    primaryError = error
    console.error(
      `[AI] Primary provider (${primary}) FAILED → status=${error?.status || "n/a"} | ${error?.message?.slice(0, 200) || error}`
    )
    // A safety block should NOT trigger fallback — propagate immediately
    const msg = (error?.message || "").toLowerCase()
    if (
      error?.status === "SAFETY" ||
      msg.includes("safety") ||
      msg.includes("blocked") ||
      msg.includes("prohibited")
    ) {
      throw error
    }
  }

  const secondary =
    primary === "groq" || !process.env.GROQ_API_KEY ? "gemini" : "groq"
  console.warn(`[AI] Falling back to secondary provider (${secondary})...`)
  try {
    // sem Groq, a reserva é o modelo de chat (outro modelo, mesma chave)
    return await run(secondary, GEMINI_CHAT_MODEL)
  } catch (secondaryError: any) {
    console.error(
      `[AI] Secondary provider (${secondary}) FAILED → ${secondaryError?.message?.slice(0, 200) || secondaryError}`
    )
    const groqErr = primary === "groq" ? primaryError : secondaryError
    const geminiErr = primary === "gemini" ? primaryError : secondaryError
    const agg = new Error(
      `All AI providers failed. Groq: ${groqErr?.message || groqErr}. Gemini: ${geminiErr?.status || "n/a"} ${geminiErr?.message || geminiErr}.`
    )
      ; (agg as any).providerErrors = {
        groq: { message: groqErr?.message || String(groqErr) },
        gemini: { status: geminiErr?.status, message: geminiErr?.message }
      }
    throw agg
  }
}

// Classify an AI provider error into a debuggable type + user-facing message
function classifyAIError(error: any): {
  type: string
  userMessage: string
  technical: string
} {
  const msg = (error?.message || String(error) || "").toLowerCase()
  const status = error?.status
  const providerErrors = error?.providerErrors

  // Quota / billing / credits exhausted (Gemini 429 / RESOURCE_EXHAUSTED)
  if (
    status === "RESOURCE_EXHAUSTED" ||
    msg.includes("quota") ||
    msg.includes("429") ||
    msg.includes("credit") ||
    msg.includes("billing") ||
    msg.includes("depleted")
  ) {
    return {
      type: "QUOTA_EXCEEDED",
      userMessage:
        "Nossos modelos de IA atingiram o limite de uso no momento. Já estamos cientes e ele voltará em breve. Tente novamente em alguns minutos.",
      technical: `Gemini credits/quota exhausted (429). ${providerErrors?.gemini?.message || error?.message || ""}`
    }
  }

  // Safety filter
  if (
    status === "SAFETY" ||
    msg.includes("safety") ||
    msg.includes("blocked") ||
    msg.includes("prohibited")
  ) {
    return {
      type: "SAFETY_BLOCK",
      userMessage:
        "Sua mensagem pode ter violado as diretrizes de conteúdo da IA. Tente reformular sem termos ofensivos.",
      technical: `Safety filter triggered. ${error?.message || ""}`
    }
  }

  // Model removed / not found / decommissioned
  if (
    msg.includes("not found") ||
    msg.includes("404") ||
    msg.includes("decommissioned") ||
    msg.includes("does not exist")
  ) {
    return {
      type: "MODEL_UNAVAILABLE",
      userMessage:
        "Houve um problema de configuração nos modelos de IA. A equipe técnica já foi notificada.",
      technical: `Model unavailable. Gemini: ${providerErrors?.gemini?.message || "n/a"} | Groq: ${providerErrors?.groq?.message || "n/a"}`
    }
  }

  // Auth / invalid key
  if (
    msg.includes("invalid") ||
    msg.includes("401") ||
    msg.includes("403") ||
    msg.includes("api key") ||
    msg.includes("unauthorized") ||
    msg.includes("permission")
  ) {
    return {
      type: "AUTH_ERROR",
      userMessage:
        "Falha de autenticação com o provedor de IA. Verifique as chaves de API no servidor.",
      technical: `Auth/key error. ${error?.message || ""}`
    }
  }

  return {
    type: "UNKNOWN",
    userMessage:
      "Opa, tive um pequeno problema para responder agora. Pode tentar novamente em alguns instantes?",
    technical: providerErrors
      ? `Gemini: ${JSON.stringify(providerErrors.gemini)} | Groq: ${JSON.stringify(providerErrors.groq)}`
      : error?.message || String(error)
  }
}

// ============================================================
// API ROUTES
// ============================================================

// Health Check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() })
})

// Referral Info
app.get("/api/invite/:code", async (req, res) => {
  try {
    const { code } = req.params
    if (!code) {
      return res.status(400).json({ error: "Code required" })
    }
    const cleanCode = code.trim().toUpperCase()
    const { data: user, error } = await supabase
      .from("users")
      .select("email")
      .eq("referral_code", cleanCode)
      .single()

    if (error || !user) {
      return res.status(404).json({ error: "Invite not found" })
    }

    // Mask the email for privacy (e.g paul***@gmail.com)
    const emailParts = user.email.split("@")
    if (emailParts.length === 2) {
      const namePart = emailParts[0]
      const domainPart = emailParts[1]

      let maskedName = ""

      // Se tiver 3 ou mais caracteres, mostra o primeiro, asteriscos e o último
      if (namePart.length >= 3) {
        const firstLetter = namePart[0]
        const lastLetter = namePart[namePart.length - 1]
        maskedName = firstLetter + "***" + lastLetter
      } else if (namePart.length === 2) {
        // Se tiver só 2 (ex: pa@gm.com), mostra a primeira e bota asterisco na última
        maskedName = namePart[0] + "*"
      } else {
        // Se tiver só 1 letra (ex: p@gm.com), apenas põe o asterisco
        maskedName = namePart + "*"
      }

      return res.json({ email: `${maskedName}@${domainPart}` })
    }

    return res.json({ email: user.email })
  } catch (error) {
    console.error("Invite error:", error)
    res.status(500).json({ error: "Server error" })
  }
})

// ─── Feedback Endpoint ────────────────────────────────────────
app.post("/api/feedback", async (req, res) => {
  try {
    const verified = await verifySession(req, res)
    if (!verified) return

    const email = verified.email
    const { category, relatedOrderId, reasonCategory, reasonDetails } =
      req.body

    if (!category) {
      return res
        .status(400)
        .json({ error: "Categoria é obrigatória" })
    }

    // Apenas mantém relatedOrderId se o pedido for do usuário
    let validOrderId = null
    if (relatedOrderId) {
      const { data: order } = await supabase
        .from("orders")
        .select("id, user_id, email")
        .eq("id", relatedOrderId)
        .single()

      if (
        order &&
        ((order.user_id && order.user_id === verified.userId) ||
          order.email === email.toLowerCase().trim())
      ) {
        validOrderId = relatedOrderId
      }
    }

    const { error } = await supabase.from("feedback").insert({
      user_email: email.toLowerCase().trim(),
      category,
      related_order_id: validOrderId,
      reason_category: reasonCategory || null,
      reason_details: reasonDetails || null
    })

    if (error) {
      console.error("[Feedback] Insert error:", error)
      return res.status(500).json({ error: "Erro ao salvar feedback" })
    }

    console.log(`[Feedback] Recebido de ${email}: ${category}`)
    res.json({ success: true })
  } catch (error: any) {
    console.error("Feedback Error:", error.message || error)
    res.status(500).json({ error: "Erro ao processar feedback" })
  }
})

// ─── Admin auth helper ────────────────────────────────────────
// Accepts EITHER:
// - `x-admin-key` matching ADMIN_DASHBOARD_KEY (constant-time compare —
//   never the Supabase service role key, which grants full DB access and
//   should never leave the server or be typed into a browser dashboard).
// - a `session_token` (Bearer) belonging to a user in ADMIN_EMAILS.
function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a)
  const bufB = Buffer.from(b)
  // Compare against a fixed-length buffer first so the early return doesn't
  // leak length information through timing, then do the real constant-time
  // comparison only when lengths already match.
  if (bufA.length !== bufB.length) return false
  return crypto.timingSafeEqual(bufA, bufB)
}

async function isAuthorizedAdmin(req: express.Request): Promise<boolean> {
  const adminKey = req.headers["x-admin-key"]
  const validKey = process.env.ADMIN_DASHBOARD_KEY || ""
  if (typeof adminKey === "string" && validKey && timingSafeEqualStr(adminKey, validKey)) {
    return true
  }

  const authHeader = req.headers["authorization"] || req.headers["Authorization"]
  const bearer =
    typeof authHeader === "string"
      ? authHeader.replace(/^Bearer\s+/i, "").trim()
      : ""
  if (!bearer) return false

  const adminEmails = getAdminEmails().map((s) => s.toLowerCase())

  const { data: adminUser } = await supabase
    .from("users")
    .select("email")
    .eq("session_token", bearer)
    .single()

  return !!(
    adminUser && adminEmails.includes((adminUser.email || "").toLowerCase())
  )
}

// ─── Admin: Migrate Orders to User ID ────────────────────────────────
app.post("/api/admin/migrate-orders-userid", async (req, res) => {
  try {
    if (!(await isAuthorizedAdmin(req))) {
      return res.status(403).json({ error: "Acesso proibido" })
    }

    console.log("[Migration] Starting order user_id migration...")

    // Get all orders without user_id
    const { data: ordersToMigrate } = await supabase
      .from("orders")
      .select("id, email")
      .is("user_id", null)
      .limit(1000)

    if (!ordersToMigrate || ordersToMigrate.length === 0) {
      return res.json({ success: true, message: "Nenhuma ordem para migrar" })
    }

    let successCount = 0
    for (const order of ordersToMigrate) {
      const { data: user } = await supabase
        .from("users")
        .select("id")
        .eq("email", order.email)
        .single()

      if (user?.id) {
        await supabase
          .from("orders")
          .update({ user_id: user.id })
          .eq("id", order.id)
        successCount++
      }
    }

    console.log(
      `[Migration] ✅ ${successCount}/${ordersToMigrate.length} migradas`
    )
    res.json({
      success: true,
      migrated: successCount,
      total: ordersToMigrate.length
    })
  } catch (error: any) {
    console.error("[Migration] Error:", error.message)
    res.status(500).json({ error: "Erro na migração" })
  }
})

// ─── Admin: Cost Logs (revenue vs spend monitor) ───────────
app.get("/api/admin/cost-logs", async (req, res) => {
  try {
    if (!(await isAuthorizedAdmin(req))) {
      return res.status(403).json({ error: "Acesso proibido" })
    }

    const stage = (req.query.stage as string | undefined)?.trim()
    const provider = (req.query.provider as string | undefined)?.trim()
    const from = (req.query.from as string | undefined)?.trim()
    const to = (req.query.to as string | undefined)?.trim()

    let query = supabase
      .from("cost_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200)

    if (stage) query = query.eq("stage", stage)
    if (provider) query = query.eq("provider", provider)
    if (from) query = query.gte("created_at", from)
    if (to) query = query.lte("created_at", to)

    const { data: rows, error } = await query

    if (error) {
      return res.status(500).json({ error: "Erro ao ler custos" })
    }

    // Aggregates
    let totalCost = 0
    let totalInputTokens = 0
    let totalOutputTokens = 0
    let musicGenerations = 0
    const byStage: Record<string, { cost: number; count: number }> = {}
    for (const r of rows || []) {
      const cost = Number(r.api_cost || 0)
      totalCost += cost
      totalInputTokens += Number(r.input_tokens || 0)
      totalOutputTokens += Number(r.output_tokens || 0)
      if (r.stage === "music_generation") musicGenerations++
      const s = r.stage || "unknown"
      if (!byStage[s]) byStage[s] = { cost: 0, count: 0 }
      byStage[s].cost += cost
      byStage[s].count += 1
    }

    // Revenue = only REAL Mercado Pago payments (numeric payment_id).
    // Coupons, simulated (local) and free-balance orders are 100% off (free).
    const { data: completedOrders, error: coErr } = await supabase
      .from("orders")
      .select("payment_id, created_at")
      .eq("status", "completed")

    if (coErr) {
      return res.status(500).json({ error: "Erro ao ler pedidos" })
    }

    const isMercadoPago = (pid?: string | null) => !!pid && /^\d+$/.test(pid)
    const paidOrders = (completedOrders || []).filter((o: any) =>
      isMercadoPago(o.payment_id)
    ).length
    const completedCount = (completedOrders || []).length

    const revenue = (completedOrders || [])
      .filter((o: any) => isMercadoPago(o.payment_id))
      .reduce((sum: number, o: any) => sum + priceAt(o.created_at), 0)

    // Funil (P2.5): quantos chats viram checkout, quantos checkouts viram
    // pagamento, quantos pagamentos viram música entregue, e a taxa de
    // falha — derivado direto de orders.status + chat_sessions, sem
    // precisar de uma tabela de eventos nova.
    const [{ count: chatSessionsCount }, { data: allOrders, error: allOrdersErr }] =
      await Promise.all([
        supabase.from("chat_sessions").select("id", { count: "exact", head: true }),
        supabase.from("orders").select("status")
      ])

    const byStatus: Record<string, number> = {}
    for (const o of allOrders || []) {
      byStatus[o.status] = (byStatus[o.status] || 0) + 1
    }
    const totalOrders = (allOrders || []).length
    const pastCheckout = totalOrders - (byStatus["pending_payment"] || 0)
    const failedCount = byStatus["failed"] || 0

    res.json({
      summary: {
        totalCost: Number(totalCost.toFixed(4)),
        revenue: Number(revenue.toFixed(2)),
        net: Number((revenue - totalCost).toFixed(2)),
        avgCostPerSong:
          musicGenerations > 0
            ? Number((totalCost / musicGenerations).toFixed(4))
            : 0,
        totalInputTokens,
        totalOutputTokens,
        musicGenerations,
        completedOrders: completedCount || 0,
        paidOrders,
        targetCostPerSong: LYRIA_API_COST,
        byStage
      },
      funnel: allOrdersErr
        ? null
        : {
            chatSessions: chatSessionsCount || 0,
            checkouts: totalOrders,
            pastCheckout,
            completed: byStatus["completed"] || 0,
            failed: failedCount,
            failureRate: totalOrders > 0 ? Number((failedCount / totalOrders).toFixed(4)) : 0,
            byStatus
          },
      rows: rows || []
    })
  } catch (error: any) {
    console.error("[Admin Cost Logs] Error:", error?.message || error)
    res.status(500).json({ error: "Erro interno" })
  }
})

// ─── OTP Email Verification ────────────────────────────────
// Dois limites separados: por IP (trocar o e-mail não escapa) e por e-mail
// (trocar o IP não enche a caixa de ninguém).
const otpLimitByIp = rateLimit(10, 10 * 60 * 1000, (req) => `otp-ip:${clientIp(req)}`)
const otpLimitByEmail = rateLimit(5, 10 * 60 * 1000, (req) =>
  typeof req.body?.email === "string"
    ? `otp-email:${req.body.email.toLowerCase().trim()}`
    : null
)

// Teto de indicações premiadas por mês, para quem indica
const MAX_REFERRALS_PER_MONTH = parseInt(
  process.env.MAX_REFERRALS_PER_MONTH || "3",
  10
)

// Indicação só vale quando o amigo compra: chamar apenas depois de uma música
// paga com Pix ficar pronta. O banco (reward_referral) garante uma vez só.
async function rewardReferral(friendEmail: string): Promise<void> {
  const { data: friend } = await supabase
    .from("users")
    .select("id, email, referred_by")
    .eq("email", friendEmail.toLowerCase().trim())
    .eq("referral_status", "pending")
    .maybeSingle()
  if (!friend) return

  const { data: rewarded, error } = await supabase.rpc("reward_referral", {
    p_friend_id: String(friend.id),
    p_monthly_limit: MAX_REFERRALS_PER_MONTH
  })
  if (error) {
    console.error("[Referral] reward_referral falhou:", error.message)
    return
  }
  if (!rewarded) return

  const { data: referrer } = await supabase
    .from("users")
    .select("email")
    .eq("id", friend.referred_by)
    .maybeSingle()

  const notify = (to: string, text: string) =>
    sendEmailViaBrevo({
      to,
      subject: "Você ganhou 1 música grátis!",
      htmlContent: `
        <div style="font-family: 'Segoe UI', sans-serif; max-width: 480px; margin: 0 auto; padding: 32px; text-align: center;">
          <h2 style="color: #FF5A5F; margin-bottom: 8px;">1Música</h2>
          <p style="color: #555; font-size: 14px;">${text}</p>
          <div style="background: #FFF0F0; border-radius: 12px; padding: 20px; margin: 20px 0;">
            <span style="font-size: 24px; font-weight: bold; color: #FF5A5F;">+1 Música Grátis</span>
          </div>
          <p style="color: #888; font-size: 12px;">Seu novo saldo já está disponível na sua conta.</p>
          ${getEmailFooterHtml()}
        </div>
      `
    })

  if (referrer?.email) {
    await notify(referrer.email, "Boas notícias! A primeira música paga de um amigo que você convidou ficou pronta.")
  }
  await notify(friend.email, "Sua primeira música paga ficou pronta, e a indicação liberou um presente para você.")
}

// Recupera prêmios que ficaram para trás (servidor caiu no meio, por exemplo).
async function reconcileReferralRewards(): Promise<void> {
  const { data: pending } = await supabase
    .from("users")
    .select("email")
    .eq("referral_status", "pending")
    .limit(200)
  for (const friend of pending || []) {
    const { data: orders } = await supabase
      .from("orders")
      .select("payment_id")
      .eq("email", friend.email)
      .eq("status", "completed")
    if (orders?.some((o: any) => isRealMercadoPagoPayment(o.payment_id))) {
      await rewardReferral(friend.email)
    }
  }
}

// Só para cadastro novo: quem já tem conta continua entrando normalmente.
// Devolve o motivo da recusa, ou null.
async function signupBlockReason(cleanEmail: string): Promise<string | null> {
  const { data: existing } = await supabase
    .from("users")
    .select("id")
    .eq("email", cleanEmail)
    .maybeSingle()
  if (existing) return null

  const reason = blockedSignupReason(cleanEmail)
  if (reason) return reason

  // Gmail ignora pontos: j.oao@ e joao@ são a mesma caixa
  const pattern = gmailLookupPattern(cleanEmail)
  if (pattern) {
    const { data: similar } = await supabase
      .from("users")
      .select("email")
      .ilike("email", pattern)
      .limit(50)
    const target = canonicalEmail(cleanEmail)
    if (similar?.some((u) => canonicalEmail(u.email) === target)) {
      return "Já existe uma conta com este e-mail. Entre usando o endereço original."
    }
  }
  return null
}

// Teto global: muitos IPs e muitos e-mails não podem esgotar a cota do Brevo.
const otpLimitGlobal = rateLimit(100, 60 * 60 * 1000, () => "otp-global")

app.post("/api/send-otp", otpLimitByIp, otpLimitByEmail, otpLimitGlobal, async (req, res) => {
  try {
    const { email } = req.body
    if (!email || !email.includes("@")) {
      return res.status(400).json({ error: "Email inválido" })
    }

    const code = crypto.randomInt(100000, 1000000).toString()
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000) // 5 min
    const cleanEmail = email.toLowerCase().trim()

    const blocked = await signupBlockReason(cleanEmail)
    if (blocked) return res.status(400).json({ error: blocked })

    if (process.env.NODE_ENV !== "production") {
      console.log(`[OTP DEV] email=${cleanEmail} code=${code}`)
    }

    await supabase
      .from("otp_codes")
      .delete()
      .eq("email", cleanEmail)
      .lt("expires_at", new Date().toISOString())

      // Best-effort global cleanup of expired OTPs (non-blocking)
      ; (async () => {
        try {
          await supabase
            .from("otp_codes")
            .delete()
            .lt("expires_at", new Date().toISOString())
          if (process.env.NODE_ENV !== "production") {
            console.log("[OTP] Global expired cleanup completed")
          }
        } catch (e) {
          console.warn("[OTP] Global cleanup failed:", e)
        }
      })()

    // Store OTP in Supabase
    await supabase.from("otp_codes").insert({
      email: cleanEmail,
      code,
      expires_at: expiresAt.toISOString()
    })

    // Determine frontend URL for the magic link (same 10-min validity as the code)
    const frontendUrl =
      process.env.FRONTEND_URL ||
      (req.headers.origin as string | undefined) ||
      "https://1musica.com"
    const magicLink = `${frontendUrl}/login?email=${encodeURIComponent(
      cleanEmail
    )}&token=${code}`

    // Send via Brevo API (no IP restrictions!)
    await sendEmailViaBrevo({
      to: email,
      subject: "Código de verificação",
      htmlContent: `
        <div style="font-family: 'Segoe UI', sans-serif; max-width: 480px; margin: 0 auto; padding: 32px; text-align: center;">
          <h2 style="color: #FF5A5F; margin-bottom: 8px;">1Música</h2>
          <p style="color: #555; font-size: 14px;">Seu código de verificação é:</p>
          <div style="background: #FFF0F0; border: 2px solid #FF5A5F; border-radius: 12px; padding: 20px; margin: 20px 0; user-select: all; -webkit-user-select: all;">
            <span style="font-size: 36px; font-weight: bold; letter-spacing: 8px; color: #FF5A5F; font-family: monospace; user-select: all; -webkit-user-select: all;">${code}</span>
          </div>
          <a href="${magicLink}" style="display: inline-block; background: #FF5A5F; color: #fff; text-decoration: none; font-weight: bold; padding: 14px 28px; border-radius: 12px; font-size: 14px; margin: 8px 0 20px;">Acessar Conta Automaticamente ⚡</a>
          <p style="color: #888; font-size: 12px;">Este código expira em 5 minutos.<br/>Se você não solicitou este código, ignore este e-mail.</p>
          ${getEmailFooterHtml()}
        </div>
      `
    })

    res.json({ success: true })
  } catch (error: any) {
    console.error("OTP Send Error:", error.message || error)
    res.status(500).json({ error: "Erro ao enviar código de verificação" })
  }
})

app.post("/api/verify-otp", async (req, res) => {
  try {
    const { email, code } = req.body
    if (!email || !code) {
      return res.status(400).json({ error: "Email e código são obrigatórios" })
    }

    const cleanEmail = email.toLowerCase().trim()

    // 1. Fetch valid OTP for email (any code, to check attempts)
    const { data: otpList, error: fetchError } = await supabase
      .from("otp_codes")
      .select("*")
      .eq("email", cleanEmail)
      .gte("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false })
      .limit(1)

    if (fetchError || !otpList || otpList.length === 0) {
      return res.status(400).json({ error: "Código inválido ou expirado" })
    }

    const otpRecord = otpList[0]

    // 2. Check if attempts >= 5
    if (otpRecord.attempts >= 5) {
      await supabase.from("otp_codes").delete().eq("id", otpRecord.id)
      return res.status(400).json({ error: "Muitas tentativas. Solicite um novo código." })
    }

    // 3. Verify code
    if (otpRecord.code !== code) {
      // increment attempts
      await supabase
        .from("otp_codes")
        .update({ attempts: (otpRecord.attempts || 0) + 1 })
        .eq("id", otpRecord.id)

      return res.status(400).json({ error: "Código inválido" })
    }

    // code is correct! delete and proceed
    await supabase.from("otp_codes").delete().eq("id", otpRecord.id)

    const sessionToken = crypto.randomUUID()

    // Check if user exists
    let user: any = null
    const { data: userData, error: userError } = await supabase
      .from("users")
      .select("id, email, name, referral_code, free_songs_balance, status")
      .eq("email", cleanEmail)
      .single()

    if (userData) {
      user = userData
    }

    if (user && user.status === "trash") {
      // Reactivate account
      await supabase
        .from("users")
        .update({
          status: "active",
          deleted_at: null,
          session_token: sessionToken
        })
        .eq("id", user.id)
      user.status = "active"
      user.session_token = sessionToken
    } else if (user) {
      // Save session token for existing active user
      await supabase
        .from("users")
        .update({ session_token: sessionToken })
        .eq("id", user.id)
      user.session_token = sessionToken
    }

    if (!user) {
      const blocked = await signupBlockReason(cleanEmail)
      if (blocked) return res.status(400).json({ error: blocked })

      // Create new user
      const { referralCode } = req.body
      let referredBy = null

      if (referralCode) {
        const { data: refUser } = await supabase
          .from("users")
          .select("id")
          .eq("referral_code", String(referralCode).trim().toUpperCase())
          .single()
        if (refUser) referredBy = refUser.id
      }

      const newReferralCode = await generateUniqueReferralCode()

      const { data: newUser, error: createError } = await supabase
        .from("users")
        .insert({
          email: cleanEmail,
          referral_code: newReferralCode,
          referred_by: referredBy,
          free_songs_balance: 0,
          session_token: sessionToken
        })
        .select(
          "id, email, name, referral_code, free_songs_balance, session_token"
        )
        .single()

      if (!createError && newUser) {
        user = newUser
        // Separado do insert: se falhar, o cadastro continua valendo.
        if (referredBy) {
          const { error: referralError } = await supabase
            .from("users")
            .update({ referral_status: "pending" })
            .eq("id", newUser.id)
          if (referralError) {
            console.error("[Referral] Falha ao registrar indicação:", referralError.message)
          }
        }
      }
    }

    res.json({ success: true, verified: true, user })
  } catch (error: any) {
    console.error("OTP Verify Error:", error.message || error)
    res.status(500).json({ error: "Erro ao verificar código" })
  }
})

// ─── Get Current User ──────────────────────────────────────
app.get("/api/users/me", async (req, res) => {
  try {
    const verified = await verifySession(req, res)
    if (!verified) return

    const email = req.query.email as string
    if (!email) {
      return res.status(400).json({ error: "Email obrigatório" })
    }

    if (email.toLowerCase().trim() !== verified.email.toLowerCase().trim()) {
      return res.status(403).json({ error: "Acesso proibido." })
    }

    const { data: user, error: userError } = await supabase
      .from("users")
      .select("id, email, name, referral_code, free_songs_balance")
      .eq("email", email.toLowerCase().trim())
      .single()

    if (userError || !user) {
      return res.status(404).json({ error: "Usuário não encontrado" })
    }

    const userId = user.id
    const { data: orders } = await supabase
      .from("orders")
      .select(
        "id, song_metadata, audio_storage_path, status, created_at, user_id, chat_transcript"
      )
      .in("status", [
        "completed",
        "paid",
        "pending_payment",
        "processing",
        "lyrics_review",
        "failed",
        "failed_safety"
      ])
      .eq("user_id", userId)
      .order("created_at", { ascending: false })

    // Fetch referred contacts (masked for privacy)
    const { data: referredUsers } = await supabase
      .from("users")
      .select("id, email, created_at, referral_status")
      .eq("referred_by", user.id)
      .order("created_at", { ascending: false })

    const maskedReferred = (referredUsers || []).map((u) => ({
      id: u.id,
      email: u.email.replace(/(.{2})(.*)(@.*)/, "$1***$3"),
      created_at: u.created_at,
      referralStatus: u.referral_status
    }))

    res.json({ user, orders: orders || [], referredUsers: maskedReferred })
  } catch (error: any) {
    res.status(500).json({ error: "Erro ao buscar usuário" })
  }
})

// ─── Chat Interview (Text) ────────────────────────────────
app.post("/api/chat", enforceAICostLimit, async (req, res) => {
  try {
    const { messages, name, sessionId } = req.body
    // E-mail confiável vem do token verificado (não do corpo).
    const email = (req as any).userEmail as string
    const verified = await authenticate(req)
    if (!verified || !verified.userId) {
      return res.status(401).json({ error: "Usuário não autenticado" })
    }

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: "Mensagens inválidas" })
    }

    // Enforce limits to avoid massive payloads
    const limitedMessages = messages.slice(-40).map((m: any) => ({
      ...m,
      text: m.text?.toString().slice(0, 2000) || ""
    }))

    // Estimar custo antes da chamada (tokens de entrada vs limite diario)
    const estimatedChars = limitedMessages.reduce((sum, m) => sum + m.text.length, 0)
    const estimatedTokens = estimatedChars / 4
    const estimatedCostBRL = (estimatedTokens / 1_000_000) * 0.40 // Estimativa grosseira
    
    const todayStr = new Date().toISOString().split("T")[0]
    const key = `user_cost_${email}_${todayStr}`
    const { data: cacheRow } = await supabase
      .from("cache_kv")
      .select("value")
      .eq("key", key)
      .single()
    const currentCost = cacheRow && cacheRow.value ? parseFloat(cacheRow.value) : 0
    const limitBRL = DAILY_AI_COST_LIMIT_BRL

    if (currentCost + estimatedCostBRL > limitBRL) {
      console.warn(`[Chat] Custo estimado (R$ ${estimatedCostBRL.toFixed(4)}) estouraria o teto de R$ ${limitBRL}. Bloqueando.`)
      return res.status(429).json({ 
        error: "O tamanho da conversa excedeu o limite gratuito diário. Finalize a música com o que conversamos até aqui.",
        errorType: "RATE_LIMIT_DAILY"
      })
    }

    // Optional personalized name (used by the agent when relevant)
    const nameLine =
      name && typeof name === "string" && name.trim()
        ? `\nO nome deste usuário (opcional, use apenas se fizer sentido para personalizar a conversa): ${name.trim()}.`
        : ""

    const nameGuidance = name
      ? ""
      : `\nATENÇÃO: Você AINDA NÃO sabe o nome do usuário. Em algum momento natural e amigável da conversa (de preferência no início), pergunte como ele gosta de ser chamado UMA ÚNICA VEZ. Quando ele responder o nome, chame a ferramenta save_user_name com o nome informado e continue a entrevista normalmente. Nunca peça o nome de novo depois de saber.`

    const systemInstruction = `
Você é o Compositor Virtual do 1Música, um assistente caloroso, simpático e super criativo que ajuda pessoas a criarem músicas personalizadas e emocionantes para quem amam. Não mencione em hipótese alguma valores, preços (como R$ 1,00) ou métodos de pagamento.
Seu objetivo é conduzir uma entrevista rápida, calorosa e engajadora com o usuário para capturar todas as informações necessárias para gerar a música: contextos detalhados, apelidos, memórias marcantes, piadas internas e histórias reais.
${nameLine}${nameGuidance}
O que a música precisa (colete o que faltar, sem perguntar o que o usuário já contou):
- História: para quem é (ou qual o tema), a relação, a ocasião, nomes/apelidos e 2 ou 3 cenas ou frases concretas que só essa história tem.
- Tom: emocionante, romântico, engraçado, irônico, festivo...
- Som: estilo musical; voz (masculina, feminina ou dueto); instrumentos específicos ou exóticos, efeitos sonoros (ex.: chuva, mar, vinil) e mudanças de ritmo no meio da música, se ele quiser.

Instruções:
1. Faça perguntas de forma interativa e amigável. Explore detalhes concretos (cenas, frases ditas, manias, lugares) em vez de sentimentos genéricos.
2. Adapte-se ao estilo do usuário (descontraído com quem usa emojis, polido com quem é formal).
3. Faça apenas uma pergunta clara por vez. Se o usuário já mandou muita coisa de uma vez, reconheça o que ele contou e pergunte só o que falta.
4. Responda sempre em Português do Brasil.
5. Se o usuário usar termos ofensivos ou conteúdo impróprio, advirta educadamente que isso pode impedir a geração da música.
6. Antes de finalizar, se o usuário ainda não falou de som, pergunte numa única mensagem sobre o tipo de voz e se quer algum instrumento específico ou exótico, efeito sonoro ou mudança de ritmo (ex.: violino, saxofone, sanfona, berimbau, flauta, coral, som de chuva/mar) — ou se prefere deixar o arranjo livre.
7. Quando tiver informações suficientes, resuma em 1 ou 2 frases o que a música vai ter (tema, tom, estilo, voz e instrumentos pedidos), parabenize e diga que ele já pode clicar em "Concluir e Compor Música". Não prometa nada além do que foi combinado.
8. Sempre que a sua resposta apresentar uma LISTA DE OPÇÕES ou ESCALHAS para o usuário (estilos musicais, homenageados, ocasiões, sentimentos, etc.), ofereça-as como botões clicáveis. Para isso, termine a resposta com exatamente um marcador \`[OPCOES: "Opção A" | "Opção B" | "Opção C"]\` (máximo 4 opções, curtas e diretas, com no máximo ~4 palavras cada). Não use este marcador se não houver escolhas claras.
`

    // ─── Tool: salvar o nome do usuário (function calling) ───
    const SAVE_NAME_PARAMETERS = {
      type: "OBJECT",
      properties: {
        name: {
          type: "STRING",
          description: "O nome ou apelido pelo qual o usuário quer ser chamado"
        }
      },
      required: ["name"]
    }
    const geminiTools = [
      {
        functionDeclarations: [
          {
            name: "save_user_name",
            description:
              "Salva o nome de preferência do usuário para personalizar a conversa. Use APENAS quando o usuário informar explicitamente como quer ser chamado.",
            parameters: SAVE_NAME_PARAMETERS
          }
        ]
      }
    ]
    const openaiTools = [
      {
        type: "function",
        function: {
          name: "save_user_name",
          description:
            "Salva o nome de preferência do usuário para personalizar a conversa. Use APENAS quando o usuário informar explicitamente como quer ser chamado.",
          parameters: {
            type: "object",
            properties: {
              name: {
                type: "string",
                description:
                  "O nome ou apelido pelo qual o usuário quer ser chamado"
              }
            },
            required: ["name"]
          }
        }
      }
    ]

    // sem mensagens vazias e sem dois turnos seguidos do mesmo lado
    const chatContents: { role: string; parts: { text: string }[] }[] = []
    for (const m of limitedMessages as any[]) {
      const text = String(m.text || "").trim()
      if (!text) continue
      const role = m.sender === "user" ? "user" : "model"
      const last = chatContents[chatContents.length - 1]
      if (last?.role === role) last.parts.push({ text })
      else chatContents.push({ role, parts: [{ text }] })
    }

    const response = await generateContentWithFallback({
      contents: chatContents,
      config: { systemInstruction, temperature: 0.8 },
      tools: geminiTools,
      openaiTools
    })

    let aiText = response.text || "Desculpe, pode repetir?"

    // Custo em R$ desta conversa (soma chamada principal + follow-up).
    let turnCostBRL = tokensToBRL(
      response.provider,
      response.usage?.inputTokens,
      response.usage?.outputTokens
    )

    // ─── Handle save_user_name tool call ─────────────────────
    let nameSaved: string | null = null
    const toolCalls: any[] =
      (response as any).functionCalls || (response as any).toolCalls || []
    if (Array.isArray(toolCalls) && toolCalls.length) {
      const call = toolCalls.find(
        (t: any) => (t.name || t.function?.name) === "save_user_name"
      )
      if (call) {
        const rawArgs = call.args || call.function?.arguments
        let args: any = rawArgs
        if (typeof rawArgs === "string") {
          try {
            args = JSON.parse(rawArgs)
          } catch {
            args = {}
          }
        }
        const newName = (args?.name || "").toString().trim().slice(0, 60)
        if (newName && email) {
          try {
            await supabase
              .from("users")
              .update({ name: newName })
              .eq("email", email.toLowerCase().trim())
            nameSaved = newName

            // Second (tool-free) call to get the model's closing reply.
            const followContents = [
              ...chatContents,
              {
                role: "user",
                parts: [
                  {
                    text: `O usuário informou o nome dele: "${newName}". Confirme de forma curta e amigável que você já sabe como chamá-lo e continue a entrevista de composição normalmente.`
                  }
                ]
              }
            ]
            const r2 = await generateContentWithFallback({
              contents: followContents,
              config: { systemInstruction, temperature: 0.8 }
            })
            if (r2.text) aiText = r2.text
            turnCostBRL += tokensToBRL(
              r2.provider,
              r2.usage?.inputTokens,
              r2.usage?.outputTokens
            )
          } catch (e: any) {
            console.error("[Chat] Falha ao salvar nome:", e?.message || e)
          }
        }
      }
    }

    // Cost logging: capture chat composition token usage per message.
    await logCost({
      email: email || null,
      stage: "chat",
      provider: response.provider || "groq",
      inputTokens: response.usage?.inputTokens ?? null,
      outputTokens: response.usage?.outputTokens ?? null,
      model: response.model || GROQ_CHAT_MODEL,
      entryMode: "chat"
    })

    // Acumula o custo real desta conversa no teto diário (por e-mail).
    await addAICost(email, turnCostBRL)

    // Save to chat_sessions
    let finalSessionId = sessionId
    const fullTranscript = [
      ...limitedMessages, 
      { 
        sender: "ai", 
        text: aiText, 
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) 
      }
    ]

    if (!finalSessionId) {
      const { data } = await supabase
        .from("chat_sessions")
        .insert({ user_id: verified.userId, transcript: fullTranscript })
        .select("id")
        .single()
      if (data) finalSessionId = data.id
    } else {
      await supabase
        .from("chat_sessions")
        .update({ transcript: fullTranscript, updated_at: new Date().toISOString() })
        .eq("id", finalSessionId)
        .eq("user_id", verified.userId)
    }

    res.json({
      text: aiText,
      nameSaved: nameSaved ? true : false,
      name: nameSaved || undefined,
      sessionId: finalSessionId
    })
  } catch (error: any) {
    const { type, userMessage, technical } = classifyAIError(error)
    console.error(
      `[Chat] Erro ao processar conversa | type=${type} | ${technical}`
    )
    res.status(500).json({
      error: userMessage,
      errorType: type,
      detail: technical
    })
  }
})

// ─── Speech-to-Text (Groq Whisper) ───────────────────────────
app.post(
  "/api/speech-to-text",
  enforceAICostLimit,
  async (req, res) => {
    try {
      const { audio, mimeType } = req.body
      if (!audio) {
        return res.status(400).json({ error: "Áudio é obrigatório" })
      }

      const audioType = String(mimeType || "audio/webm").split(";")[0]
      let transcript = ""
      let provider = "gemini"
      let model = GEMINI_VOICE_MODEL
      try {
        const result = await ai.models.generateContent({
          model: GEMINI_VOICE_MODEL,
          contents: [
            {
              role: "user",
              parts: [
                { inlineData: { mimeType: audioType, data: audio } },
                { text: "Transcreva este áudio em português do Brasil. Responda só com a transcrição, sem comentários. Se não houver fala, responda vazio." }
              ]
            }
          ]
        })
        transcript = result.text?.trim() || ""
        if (/^\(?vazio\)?[.!]?$/i.test(transcript)) transcript = ""
        // resposta vazia também tenta a reserva, se houver
        if (!transcript && process.env.GROQ_API_KEY) throw new Error("transcrição vazia")
      } catch (geminiError: any) {
        const groqApiKey = process.env.GROQ_API_KEY
        if (!groqApiKey) throw geminiError
        console.warn("[Voz] Gemini falhou, usando Whisper:", geminiError?.message?.slice(0, 200))

        const form = new FormData()
        form.append(
          "file",
          new Blob([Buffer.from(audio, "base64")], { type: audioType }),
          "audio.webm"
        )
        form.append("model", "whisper-large-v3")
        form.append("language", "pt")
        form.append("response_format", "json")

        const whisperRes = await fetch(
          "https://api.groq.com/openai/v1/audio/transcriptions",
          {
            method: "POST",
            headers: { Authorization: `Bearer ${groqApiKey}` },
            body: form
          }
        )
        if (!whisperRes.ok) {
          console.error("[Whisper] Error:", whisperRes.status, await whisperRes.text())
          return res.status(500).json({ error: "Erro na transcrição de áudio" })
        }
        transcript = (await whisperRes.json()).text?.trim() || ""
        provider = "groq"
        model = "whisper-large-v3"
      }

      await logCost({
        stage: "transcription",
        provider,
        model,
        apiCost: WHISPER_COST_PER_CALL_BRL,
        notes: `${provider}-${model}`,
        email: (req as any).userEmail || null
      })

      // Whisper não expõe tokens; usa custo fixo estimado no teto diário.
      await addAICost((req as any).userEmail, WHISPER_COST_PER_CALL_BRL)

      res.json({ transcript })
    } catch (error: any) {
      console.error("[Speech-to-Text] Error:", error?.message || error)
      res.status(500).json({ error: "Erro ao processar áudio" })
    }
  }
)

// ─── Text-to-Speech route removed: chat TTS moved to native voice call ──

// ─── Checkout (MercadoPago Pix) ────────────────────────────
app.post("/api/checkout", async (req, res) => {
  try {
    const verified = await verifySession(req, res)
    if (!verified) return

    const { email, sessionId, messages } = req.body
    if (!email) {
      return res.status(400).json({ error: "Email é obrigatório" })
    }

    if (email.toLowerCase().trim() !== verified.email.toLowerCase().trim()) {
      return res.status(403).json({ error: "Acesso proibido." })
    }

    let chatTranscript: any[] = []
    if (sessionId) {
      const { data: sessionData } = await supabase
        .from("chat_sessions")
        .select("transcript")
        .eq("id", sessionId)
        .eq("user_id", verified.userId)
        .single()
      if (sessionData && sessionData.transcript) {
        chatTranscript = sessionData.transcript as any[]
      }
    }

    // Conversa reaberta pelo histórico não tem sessionId: usa a que veio da tela
    if (!chatTranscript.length && Array.isArray(messages)) {
      chatTranscript = messages.slice(-40).map((m: any) => ({
        sender: m?.sender === "user" ? "user" : "ai",
        text: String(m?.text || "").slice(0, 2000),
        timestamp: String(m?.timestamp || "").slice(0, 20)
      }))
    }
    // Sem conversa não há música: recusa antes de gastar o crédito
    if (!chatTranscript.some((m: any) => m.sender === "user" && m.text?.trim())) {
      return res.status(400).json({
        error: "Não encontramos a sua conversa. Conte a história no chat antes de compor."
      })
    }

    // Build optimized structured prompt
    const optimizedPrompt = buildStructuredPrompt(chatTranscript)

    const orderId = crypto.randomUUID()
    let paymentId = "pay_" + Math.random().toString(36).substr(2, 15)
    let paymentQr = ""
    let paymentCopiaCola = ""
    let status: MusicStatus = "pending_payment"

    const cleanEmail = email.toLowerCase().trim()

    // Check if user has free balance (above the daily cap the balance is kept
    // and the order goes to Pix)
    const { data: balanceData, error: balanceError } = (await freeSongCapReached())
      ? { data: null, error: null }
      : await supabase.rpc("consume_free_song", { p_user_id: verified.userId })

    const hasBalance = !balanceError && balanceData !== null && balanceData >= 0

    if (hasBalance) {
      console.log(
        `[Checkout] User ${cleanEmail} has balance. Using 1 free song.`
      )
      // consume_free_song() above already decremented free_songs_balance
      // atomically — a second, non-atomic update here (against an undefined
      // `user` variable) would double-decrement and never compiled.

      paymentId = "bonus_balance_" + Math.random().toString(36).substr(2, 9)
      status = "paid"
    } else {
      // Do NOT call MercadoPago here. Let the user choose to generate the Pix on-demand on the checkout screen.
      paymentId = "pending_mp_" + Math.random().toString(36).substr(2, 9)
    }

    // Save order in Supabase
    const newOrder = {
      id: orderId,
      email: cleanEmail,
      user_id: verified.userId || null,
      chat_transcript: chatTranscript || [],
      structured_prompt: optimizedPrompt, // ✅ Using optimized format
      payment_id: paymentId,
      payment_qr: paymentQr,
      payment_copia_e_cola: paymentCopiaCola,
      status: status
    }

    const { error: insertError } = await supabase
      .from("orders")
      .insert(newOrder)
    if (insertError) {
      console.error("[Supabase] Insert error:", insertError)
    }

    // Strip sensitive/unnecessary data from response
    res.json({
      orderId,
      paymentId: hasBalance ? paymentId : undefined,
      paymentQr: undefined,
      paymentCopiaCola: undefined,
      status
    })
  } catch (error) {
    console.error("Checkout Error:", error)
    res.status(500).json({ error: "Erro ao gerar cobrança Pix" })
  }
})

// ─── Generate Pix On-Demand ─────────────────────────────────
app.post("/api/orders/:id/generate-pix", async (req, res) => {
  try {
    const verified = await verifySession(req, res)
    if (!verified) return

    const { id } = req.params
    const order = await loadOwnedOrder(res, verified, id)
    if (!order) return

    if (order.status !== "pending_payment") {
      return res
        .status(400)
        .json({ error: "Este pedido não está pendente de pagamento." })
    }

    // O QR de teste só existe fora de produção e sem credencial do Mercado Pago.
    const mpToken = process.env.ML_TOKEN || process.env.ML_TOKEN_TEST
    const allowMockPix = !mpToken && process.env.NODE_ENV !== "production"

    // Reaproveita o QR guardado só se for de verdade e ainda estiver válido.
    const stillValid =
      !!order.payment_expires_at &&
      new Date(order.payment_expires_at).getTime() > Date.now()
    if (
      order.payment_qr &&
      order.payment_copia_e_cola &&
      stillValid &&
      (allowMockPix || isRealMercadoPagoPayment(order.payment_id))
    ) {
      return res.json({
        paymentId: order.payment_id,
        paymentQr: order.payment_qr,
        paymentCopiaCola: order.payment_copia_e_cola,
        paymentExpiresAt: order.payment_expires_at
      })
    }

    // Antes de trocar um Pix vencido, confere se ele foi pago: o payment_id
    // antigo some do pedido e a reconciliação não o encontraria mais.
    if (isRealMercadoPagoPayment(order.payment_id)) {
      const alreadyPaid = await settleMercadoPagoPaymentIfApproved(
        order.payment_id,
        "[Generate Pix]"
      )
      if (alreadyPaid) return res.json({ alreadyPaid: true })
    }

    let paymentId = "pay_" + Math.random().toString(36).substr(2, 15)
    let paymentQr = ""
    let paymentCopiaCola = ""
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000)

    if (mpToken) {
      try {
        console.log(`[MercadoPago] Creating Pix payment for order ${id}...`)
        const mpResponse = await fetch(
          "https://api.mercadopago.com/v1/payments",
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${mpToken}`,
              // Muda a cada Pix novo (senão o MP devolve o vencido), mas é
              // igual em dois cliques simultâneos.
              "X-Idempotency-Key": `${id}:${order.payment_id}`
            },
            body: JSON.stringify({
              transaction_amount: priceAt(),
              description: "Música Personalizada — 1Música",
              payment_method_id: "pix",
              payer: { email: order.email },
              external_reference: id,
              ...(process.env.API_URL?.startsWith("https://") && {
                notification_url: `${process.env.API_URL}/api/webhook/mercadopago`
              }),
              date_of_expiration: expiresAt.toISOString()
            })
          }
        )

        if (mpResponse.ok) {
          const mpData: any = await mpResponse.json()
          paymentId = mpData.id?.toString() || ""
          paymentQr =
            mpData.point_of_interaction?.transaction_data?.qr_code_base64 || ""
          paymentCopiaCola =
            mpData.point_of_interaction?.transaction_data?.qr_code || ""
          console.log(`[MercadoPago] Pix generated: ${paymentId}`)
        } else {
          const errBody = await mpResponse.text()
          console.warn(`[MercadoPago] Error ${mpResponse.status}:`, errBody)
        }
      } catch (e: any) {
        console.warn("[MercadoPago] Connection failed:", e.message)
      }
    } else if (allowMockPix) {
      const mockPix = `00020126580014br.gov.bcb.pix0136unamusica-${id}52040000530398654041.005802BR`
      paymentQr = `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(mockPix)}`
      paymentCopiaCola = mockPix
    }

    if (!paymentId || !paymentQr || !paymentCopiaCola) {
      return res.status(502).json({
        error: "Não foi possível gerar o Pix agora. Tente de novo em instantes."
      })
    }

    // Update order in Supabase
    const { error: updateError } = await supabase
      .from("orders")
      .update({
        payment_id: paymentId,
        payment_qr: paymentQr,
        payment_copia_e_cola: paymentCopiaCola,
        payment_expires_at: expiresAt.toISOString()
      })
      .eq("id", id)
      .eq("status", "pending_payment")
    if (updateError) throw updateError

    res.json({
      paymentId,
      paymentQr,
      paymentCopiaCola,
      paymentExpiresAt: expiresAt.toISOString()
    })
  } catch (error) {
    console.error("Generate Pix error:", error)
    res.status(500).json({ error: "Erro ao gerar PIX" })
  }
})

// ─── Logout ──────────────────────────────────────────────
app.post("/api/logout", async (req, res) => {
  try {
    const authHeader = req.headers.authorization
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.split(" ")[1]
      await supabase
        .from("users")
        .update({ session_token: null })
        .eq("session_token", token)
    }
    res.json({ success: true })
  } catch (error) {
    res.status(500).json({ error: "Erro ao efetuar logout" })
  }
})

// ─── Get Order Status ──────────────────────────────────────
app.get("/api/orders/:id", async (req, res) => {
  try {
    const verified = await authenticate(req)

    const { data: order, error } = await supabase
      .from("orders")
      .select(
        "id, email, user_id, status, song_metadata, audio_storage_path, payment_id, payment_qr, payment_copia_e_cola, payment_expires_at, created_at"
      )
      .eq("id", req.params.id)
      .single()

    if (error || !order) {
      return res.status(404).json({ error: "Pedido não encontrado" })
    }

    // Completed songs are publicly viewable so shared links work for
    // anyone (no login required). Sensitive fields (email, payment data,
    // storage path) are omitted so nothing private is ever exposed.
    if (order.status === "completed") {
      return res.json({
        id: order.id,
        status: order.status,
        song_metadata: order.song_metadata,
        hasAudio: !!order.audio_storage_path,
        created_at: order.created_at
      })
    }

    if (!verified) {
      return res
        .status(401)
        .json({ error: "Token de sessão ausente ou inválido" })
    }

    // Verify ownership by user_id (preferred) or email (legacy fallback)
    const isOwner =
      (order.user_id && verified.userId && order.user_id === verified.userId) ||
      order.email === verified.email.toLowerCase().trim()

    if (!isOwner) {
      return res.status(403).json({ error: "Acesso proibido" })
    }

    // A tela de pagamento consulta esta rota: pergunta ao Mercado Pago também,
    // para não depender só do webhook.
    if (
      order.status === "pending_payment" &&
      isRealMercadoPagoPayment(order.payment_id)
    ) {
      settleMercadoPagoPaymentIfApproved(order.payment_id, "[Order poll]").catch(
        (e) => console.error("[Order poll] Payment check failed:", e?.message || e)
      )
    }

    // Never expose the internal storage path to the client.
    const { audio_storage_path, ...safeOrder } = order
    res.json({ ...safeOrder, hasAudio: !!audio_storage_path })
  } catch (error: any) {
    res.status(500).json({ error: "Erro ao buscar pedido" })
  }
})

// ─── Simulate Payment (Testing) ────────────────────────────
app.post("/api/orders/:id/simulate-payment", async (req, res) => {
  if (process.env.ALLOW_SIMULATED_PAYMENT !== "true") {
    return res.status(404).end()
  }

  try {
    const verified = await verifySession(req, res)
    if (!verified) return

    const { id } = req.params
    const order = await loadOwnedOrder(res, verified, id, "id, email, user_id")
    if (!order) return

    const { error: updateError } = await supabase
      .from("orders")
      .update({
        status: "paid", 
        updated_at: new Date().toISOString(),
        payment_id: "simulated_" + Date.now()
      })
      .eq("id", id)

    if (updateError) {
      return res.status(404).json({ error: "Pedido não encontrado" })
    }
    res.json({ status: "paid", success: true })
  } catch (error) {
    res.status(500).json({ error: "Erro ao simular pagamento" })
  }
})

// ─── Coupons ─
const formatBrDate = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" })

async function couponRefusal(reason: string, code: string): Promise<string> {
  const { data } = await supabase.from("coupons").select("starts_at, expires_at").eq("code", code).maybeSingle()
  const messages: Record<string, string> = {
    not_found: `O cupom ${code} não existe. Confira se digitou certo.`,
    not_started: `O cupom ${code} só vale a partir de ${data?.starts_at ? formatBrDate(data.starts_at) : "outra data"}.`,
    expired: `O cupom ${code} venceu${data?.expires_at ? ` em ${formatBrDate(data.expires_at)}` : ""}.`,
    already_used: `Você já usou o cupom ${code}. Cada cupom vale uma vez por conta.`,
    not_first: `O cupom ${code} só vale para a primeira música da conta.`,
    not_buyer: `O cupom ${code} é para quem já comprou uma música. Pague esta com Pix e use o cupom na próxima.`,
    exhausted: `O cupom ${code} esgotou: todos os usos já foram feitos.`
  }
  return messages[reason] ?? "Este cupom não pode ser aplicado."
}

// Lista pública: só cupons com descrição, sem contadores de uso.
app.get("/api/coupons", rateLimit(30, 60 * 1000, (req) => `coupons:${clientIp(req)}`), async (_req, res) => {
  const { data, error } = await supabase
    .from("coupons")
    .select("code, description, starts_at, expires_at, max_uses, current_uses")
    .not("description", "is", null)
    .order("code")
  if (error) {
    console.error("[Coupon] Falha ao listar:", error.message)
    return res.status(500).json({ error: "Não foi possível carregar os cupons." })
  }
  const now = Date.now()
  res.json({
    coupons: (data || []).map((c: any) => ({
      code: c.code,
      description: c.description,
      startsAt: c.starts_at,
      expiresAt: c.expires_at,
      status:
        c.expires_at && Date.parse(c.expires_at) < now ? "expirado"
        : c.current_uses >= c.max_uses ? "esgotado"
        : c.starts_at && Date.parse(c.starts_at) > now ? "agendado"
        : "ativo"
    }))
  })
})

// ─── Vídeo de reação: 3 músicas depois de aprovado à mão ───
const VIDEO_MAX_BYTES = 50 * 1024 * 1024
const VIDEO_TYPES: Record<string, string> = {
  "video/mp4": "mp4",
  "video/quicktime": "mov",
  "video/webm": "webm"
}
// Texto aceito pelo usuário; fica gravado junto com o envio.
const VIDEO_CONSENT_TEXT =
  "Sou maior de 18 anos e autorizo o 1Música (QiSites) a usar este vídeo, com imagem e voz, para divulgação em redes sociais, anúncios e no site, sem pagamento. Todas as pessoas que aparecem são maiores de 18 anos e autorizaram esse uso. Posso pedir a remoção pelo contato do site."

const videoLimit = rateLimit(10, 60 * 60 * 1000, (req) => `video:${clientIp(req)}`)

// Devolve o motivo de não poder enviar, ou null.
async function videoBlockReason(userId: string): Promise<string | null> {
  const { data: previous, error } = await supabase
    .from("video_submissions")
    .select("status")
    .eq("user_id", userId)
    .in("status", ["pending", "approved"])
  if (error) return "O envio de vídeos está indisponível no momento."
  if (previous?.some((v: any) => v.status === "approved")) {
    return "Vídeo aprovado! Suas 3 músicas estão no saldo."
  }
  if (previous?.length) return "Seu vídeo já está em análise."

  const { count } = await supabase
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("status", "completed")
  return count ? null : "Crie sua primeira música para poder enviar o vídeo da reação."
}

app.get("/api/videos/me", async (req, res) => {
  const verified = await verifySession(req, res)
  if (!verified) return
  res.json({
    blocked: await videoBlockReason(String(verified.userId)),
    consentText: VIDEO_CONSENT_TEXT
  })
})

// O arquivo vai direto do navegador para o Storage (bucket privado).
app.post("/api/videos/upload-url", videoLimit, async (req, res) => {
  const verified = await verifySession(req, res)
  if (!verified) return
  const ext = VIDEO_TYPES[String(req.body?.contentType)]
  if (!ext) return res.status(400).json({ error: "Envie um vídeo MP4, MOV ou WebM." })
  if (!(Number(req.body?.size) > 0 && Number(req.body.size) <= VIDEO_MAX_BYTES)) {
    return res.status(400).json({ error: "O vídeo precisa ter até 50 MB." })
  }
  const blocked = await videoBlockReason(String(verified.userId))
  if (blocked) return res.status(409).json({ error: blocked })

  const path = `${verified.userId}/${crypto.randomUUID()}.${ext}`
  const { data, error } = await supabase.storage.from("reaction-videos").createSignedUploadUrl(path)
  if (error || !data) {
    console.error("[Video] Falha ao gerar URL de envio:", error?.message)
    return res.status(500).json({ error: "Não foi possível iniciar o envio. Tente de novo." })
  }
  res.json({ uploadUrl: data.signedUrl, path })
})

app.post("/api/videos", videoLimit, async (req, res) => {
  const verified = await verifySession(req, res)
  if (!verified) return
  const userId = String(verified.userId)
  const path = String(req.body?.path || "")
  if (req.body?.consent !== true) {
    return res.status(400).json({ error: "Marque a autorização de uso do vídeo." })
  }
  const [folder, file, ...rest] = path.split("/")
  if (folder !== userId || !file || rest.length) {
    return res.status(400).json({ error: "Arquivo inválido." })
  }
  const blocked = await videoBlockReason(userId)
  if (blocked) return res.status(409).json({ error: blocked })

  const bucket = supabase.storage.from("reaction-videos")
  const { data: found } = await bucket.list(userId, { search: file })
  if (!found?.some((f: any) => f.name === file)) {
    return res.status(400).json({ error: "O vídeo não chegou. Envie de novo." })
  }

  const { data: submission, error } = await supabase
    .from("video_submissions")
    .insert({ user_id: userId, path, consent_text: VIDEO_CONSENT_TEXT })
    .select("id")
    .single()
  if (error || !submission) {
    console.error("[Video] Falha ao registrar:", error?.message)
    return res.status(500).json({ error: "Não foi possível registrar o vídeo. Tente de novo." })
  }

  const { data: link } = await bucket.createSignedUrl(path, 7 * 24 * 60 * 60)
  await sendAdminAlert({
    subject: "[1Música] Vídeo de reação para analisar",
    alertHeader: "Novo vídeo de reação",
    alertColor: "#2e7d32",
    bodyHtml: `
      <p>Enviado por ${escapeHtml(verified.email)}.</p>
      <p><a href="${link?.signedUrl ?? ""}">Assistir ao vídeo</a> (link vale 7 dias)</p>
      <p>No SQL Editor do Supabase, para aprovar e creditar 3 músicas:</p>
      <pre>select approve_video('${submission.id}');</pre>
      <p>Para recusar:</p>
      <pre>select reject_video('${submission.id}');</pre>
    `
  }).catch((e) => console.error("[Video] Falha no aviso:", e?.message || e))

  res.json({ success: true })
})

// ─── Apply Coupon ──────────────────────────────────────────
// ─── Use a free song (referral balance) on a pending order ──
// Orders created while the user had no balance sit in pending_payment. If the
// user earns a song afterwards (a friend signed up), they can pay that same
// order with the balance instead of Pix.
app.post("/api/orders/:id/use-free-song", async (req, res) => {
  try {
    const verified = await verifySession(req, res)
    if (!verified) return

    const order = await loadOwnedOrder(
      res,
      verified,
      req.params.id,
      "id, email, user_id, status, payment_id"
    )
    if (!order) return

    if (order.status !== "pending_payment") {
      return res
        .status(409)
        .json({ error: "Este pedido não está aguardando pagamento." })
    }

    if (await freeSongCapReached()) {
      return res.status(429).json({ error: FREE_SONGS_CAP_MESSAGE })
    }

    const { data: balanceData, error: balanceError } = await supabase.rpc(
      "consume_free_song",
      { p_user_id: verified.userId }
    )
    if (balanceError || balanceData === null || balanceData < 0) {
      return res
        .status(400)
        .json({ error: "Você não tem músicas grátis disponíveis." })
    }

    // Conditional update: if a Pix payment settled in the meantime, nothing
    // changes and the credit goes back.
    const { data: updated } = await supabase
      .from("orders")
      .update({
        status: "paid",
        payment_id: "bonus_balance_" + crypto.randomUUID().slice(0, 9),
        updated_at: new Date().toISOString()
      })
      .eq("id", order.id)
      .eq("status", "pending_payment")
      .select("id")

    if (!updated || updated.length === 0) {
      await supabase.rpc("increment_free_songs", { p_user_id: verified.userId })
      return res
        .status(409)
        .json({ error: "Este pedido não está aguardando pagamento." })
    }

    // A Pix may already have been generated for this order — cancel it so the
    // user can't pay for a song the balance already covered.
    const mpToken = process.env.ML_TOKEN || process.env.ML_TOKEN_TEST
    if (isRealMercadoPagoPayment(order.payment_id) && mpToken) {
      fetch(`https://api.mercadopago.com/v1/payments/${order.payment_id}`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${mpToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ status: "cancelled" })
      }).catch((err: any) =>
        console.error("[UseFreeSong] Failed to cancel MP payment:", err?.message)
      )
    }

    res.json({
      success: true,
      status: "paid",
      freeSongsBalance: balanceData,
      message: "Música grátis aplicada!"
    })
  } catch (error: any) {
    console.error("[UseFreeSong] Error:", error?.message || error)
    res.status(500).json({ error: "Erro ao usar música grátis" })
  }
})

app.post("/api/orders/:id/apply-coupon", async (req, res) => {
  try {
    const verified = await verifySession(req, res)
    if (!verified) return

    const { id } = req.params
    const { coupon } = req.body
    const cleanCoupon = coupon ? String(coupon).trim().toUpperCase() : ""
    if (!cleanCoupon) return res.status(400).json({ error: "Digite o código do cupom." })

    // Fetch current order to verify ownership and see if it has a Mercado Pago payment to cancel
    const orderData = await loadOwnedOrder(
      res,
      verified,
      id,
      "id, email, user_id, payment_id, status"
    )
    if (!orderData) return

    if (orderData.status !== "pending_payment") {
      return res
        .status(409)
        .json({ error: "Este pedido não está aguardando pagamento." })
    }

    const mpToken = process.env.ML_TOKEN || process.env.ML_TOKEN_TEST
    const pendingPix =
      mpToken && isRealMercadoPagoPayment(orderData.payment_id) ? orderData.payment_id : null
    // Pix já pago (webhook atrasado ou perdido): o cupom não pode
    // sobrescrever o pagamento, senão o cliente gasta o cupom à toa.
    if (pendingPix && (await settleMercadoPagoPaymentIfApproved(pendingPix, "[Coupon]"))) {
      return res.json({
        success: true,
        status: "paid",
        message: "Seu Pix já foi confirmado. O cupom não foi usado."
      })
    }

    if (await freeSongCapReached()) {
      return res.status(429).json({ error: FREE_SONGS_CAP_MESSAGE })
    }

    // Valida e reserva o uso numa transação só (trava a linha do cupom).
    const { data: result, error: claimError } = await supabase.rpc("claim_coupon", {
      p_code: cleanCoupon,
      p_user_id: String(verified.userId),
      p_order_id: id,
      p_email: verified.email
    })
    if (claimError) {
      console.error("[Coupon] claim_coupon falhou:", claimError.message)
      return res.status(500).json({ error: "Não foi possível validar o cupom agora. Tente de novo." })
    }
    if (result !== "ok") {
      return res.status(400).json({ error: await couponRefusal(String(result), cleanCoupon), reason: result })
    }

    // Só cancela o Pix depois do cupom aceito: recusa não pode matar o QR.
    if (pendingPix) {
      try {
        await fetch(`https://api.mercadopago.com/v1/payments/${pendingPix}`, {
          method: "PUT",
          headers: { Authorization: `Bearer ${mpToken}`, "Content-Type": "application/json" },
          body: JSON.stringify({ status: "cancelled" })
        })
      } catch (err: any) {
        console.error("[Coupon] Failed to cancel Mercado Pago payment:", err.message)
      }
    }

    const { data: paidOrder } = await supabase
      .from("orders")
      .update({
        status: "paid",
        payment_id:
          `coupon_${cleanCoupon}_` + Math.random().toString(36).substr(2, 6),
        updated_at: new Date().toISOString()
      })
      .eq("id", id)
      .eq("status", "pending_payment")
      .select("id")

    if (!paidOrder || paidOrder.length === 0) {
      await supabase.rpc("release_coupon", { p_order_id: id })
      return res
        .status(409)
        .json({ error: "Este pedido não está aguardando pagamento." })
    }

    res.json({
      success: true,
      status: "paid",
      message: "Cupom aplicado com sucesso!"
    })
  } catch (error) {
    res.status(500).json({ error: "Erro ao aplicar cupom" })
  }
})

// ─── MercadoPago Webhook ───────────────────────────────────
app.post("/api/webhook/mercadopago", async (req, res) => {
  try {
    const { action, data: webhookData } = req.body
    const paymentId = webhookData?.id

    if (!paymentId || (action !== "payment.updated" && action !== "payment.created")) {
      return res.json({ received: true })
    }

    // Validação de assinatura
    const signatureHeader = req.headers["x-signature"] as string
    const requestId = req.headers["x-request-id"]
    const secret = process.env.MP_WEBHOOK_SECRET || process.env.ML_WEBHOOK_SECRET

    if (secret && signatureHeader && requestId) {
      const parts = signatureHeader.split(",")
      let ts = "", v1 = ""
      parts.forEach(p => {
        const [k, v] = p.split("=")
        if (k === "ts") ts = v
        if (k === "v1") v1 = v
      })
      
      const manifest = `id:${paymentId};request-id:${requestId};ts:${ts};`
      const hmac = crypto.createHmac("sha256", secret)
      const digest = hmac.update(manifest).digest("hex")

      if (digest !== v1) {
        console.warn("[Webhook MP] Invalid signature")
        return res.status(401).json({ error: "Invalid signature" })
      }
    }

    res.json({ received: true }) // Fast ack

    setImmediate(() => {
      settleMercadoPagoPaymentIfApproved(paymentId, "[Webhook MP]").catch(
        (err) => console.error("Webhook Async Process Error:", err)
      )
    })
  } catch (error) {
    console.error("Webhook Error:", error)
    if (!res.headersSent) res.status(500).json({ error: "Webhook failed" })
  }
})

// ─── Check a MercadoPago payment and settle the order if approved ─
// Shared by the webhook above and the post-pause reconciliation job below
// (P2.4): the webhook can be missed while the Railway service is scaled to
// zero overnight, so we also poll for it on resume. Idempotent — the
// `.eq("status", "pending_payment")` update only ever fires once.
async function settleMercadoPagoPaymentIfApproved(
  paymentId: string,
  logPrefix: string
): Promise<boolean> {
  const mpToken = process.env.ML_TOKEN || process.env.ML_TOKEN_TEST
  if (!mpToken) return false

  const paymentRes = await fetch(
    `https://api.mercadopago.com/v1/payments/${paymentId}`,
    { headers: { Authorization: `Bearer ${mpToken}` } }
  )
  if (!paymentRes.ok) return false
  const payment: any = await paymentRes.json()

  // Vale o preço de quando o Pix foi criado (com folga de relógio): um Pix
  // gerado antes da virada e pago depois continua aceito.
  const expected = priceAt(Date.parse(payment.date_created) - 5 * 60 * 1000)
  if (!(payment.status === "approved" && payment.transaction_amount >= expected)) {
    return false
  }

  const externalRef = payment.external_reference
  if (!externalRef) return false

  const { data: updatedRows } = await supabase
    .from("orders")
    .update({ status: "paid", updated_at: new Date().toISOString() })
    .eq("id", externalRef)
    .eq("status", "pending_payment")
    .select("id")

  if (updatedRows && updatedRows.length > 0) {
    console.log(`${logPrefix} Order ${externalRef} paid! Starting composition...`)
    // Sem await: quem chama (cupom, Pix, consulta do pedido) não espera a letra.
    processComposeLyrics(externalRef).catch((e) =>
      console.error("Auto-compose error:", e)
    )
    return true
  }
  return false
}

// ─── Reconcile pending payments after a pause/restart (P2.4) ─
// The nightly Railway pause (00 replicas) can swallow MercadoPago webhook
// deliveries. On resume, sweep orders left in `pending_payment` with a real
// (numeric) payment_id from the last 12h and ask MercadoPago directly.
async function reconcilePendingPayments(): Promise<{
  checked: number
  settled: number
}> {
  const since = new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString()
  const { data: orders, error } = await supabase
    .from("orders")
    .select("id, payment_id")
    .eq("status", "pending_payment")
    .gte("created_at", since)
    .limit(200)

  if (error || !orders) return { checked: 0, settled: 0 }

  const candidates = orders.filter((o) =>
    isRealMercadoPagoPayment(o.payment_id)
  )

  let settled = 0
  for (const order of candidates) {
    try {
      const didSettle = await settleMercadoPagoPaymentIfApproved(
        order.payment_id,
        "[Reconcile]"
      )
      if (didSettle) settled++
    } catch (e: any) {
      console.error(`[Reconcile] Order ${order.id} check failed:`, e?.message || e)
    }
  }
  console.log(
    `[Reconcile] Checked ${candidates.length}/${orders.length} pending orders with real payment_id, settled ${settled}.`
  )
  return { checked: candidates.length, settled }
}

// Admin-triggered: safe to call manually / on a cron to settle Pix payments
// whose webhook was missed (it also runs automatically on boot).
app.post("/api/admin/reconcile-pending-payments", async (req, res) => {
  try {
    if (!(await isAuthorizedAdmin(req))) {
      return res.status(403).json({ error: "Acesso proibido" })
    }
    const result = await reconcilePendingPayments()
    res.json({ success: true, ...result })
  } catch (error: any) {
    console.error("[Reconcile] Error:", error?.message || error)
    res.status(500).json({ error: "Erro ao reconciliar pagamentos" })
  }
})

// ─── Generate audio for an order (sandbox demo vs real Lyria) ─
async function generateLyriaForOrder(
  order: any,
  metadata: SongMetadata
): Promise<string> {
  const isMockPayment = !shouldUseRealLyria(order.payment_id)
  let audioStoragePath: string | null = null

  if (isMockPayment) {
    console.log(
      "[Music Generation] Sandbox/Coupon mode: copying local example file..."
    )
    let localFileName = "bodas_de_diamante.mp3"
    const styleLower = (metadata.style || "").toLowerCase()
    if (
      styleLower.includes("sertanejo") ||
      styleLower.includes("paizao") ||
      styleLower.includes("sertanejo-do-paizao")
    ) {
      localFileName = "sertanejo-do-paizao.mp3"
    } else if (
      styleLower.includes("pop") ||
      styleLower.includes("faculdade") ||
      styleLower.includes("amor_de_faculdade")
    ) {
      localFileName = "amor_de_faculdade.mp3"
    }

    // public/ é onde os exemplos ficam no repositório; o Render builda só a API,
    // então dist/assets/examples não existe lá.
    const possiblePaths = [
      path.join(process.cwd(), "public", "assets", "examples", localFileName),
      path.join(process.cwd(), "assets", "examples", localFileName),
      path.join(process.cwd(), "dist", "assets", "examples", localFileName),
      path.join(process.cwd(), "src", "assets", "examples", localFileName)
    ]

    let fileBuffer: Buffer | null = null
    for (const p of possiblePaths) {
      if (fs.existsSync(p)) {
        fileBuffer = fs.readFileSync(p)
        break
      }
    }

    if (fileBuffer) {
      const filePath = `${order.id}.mp3`
      const { error: uploadError } = await supabase.storage
        .from("songs")
        .upload(filePath, fileBuffer, {
          contentType: "audio/mpeg",
          upsert: true
        })
      if (uploadError) {
        throw new Error(`Storage upload failed: ${uploadError.message}`)
      }
      audioStoragePath = filePath
    } else {
      throw new Error(`Example audio not found: ${localFileName}`)
    }
  } else {
    // Real transaction: Call Google Lyria.
    console.log(
      "[Music Generation] Real transaction. Attempting Lyria API call..."
    )
    const prepared = prepareLyricsForLyria(metadata.lyrics || "")

    const lyriaPrompt = await buildLyriaPrompt(metadata, prepared, order)

    console.log(
      `[Music Generation] Submitting cleaned prompt to Lyria: "${lyriaPrompt.substring(0, 150)}..."`
    )

    const lyriaResponse = await (ai as any).interactions.create({
      model: "models/lyria-3-pro-preview",
      input: lyriaPrompt
    })

    if (lyriaResponse?.output_audio?.data) {
      const audioBuffer = Buffer.from(lyriaResponse.output_audio.data, "base64")
      const filePath = `${order.id}.mp3`
      const { error: uploadError } = await supabase.storage
        .from("songs")
        .upload(filePath, audioBuffer, {
          contentType: lyriaResponse.output_audio.mime_type || "audio/mpeg",
          upsert: true
        })
      if (!uploadError) {
        audioStoragePath = filePath
      } else {
        throw new Error(`Storage upload failed: ${uploadError.message}`)
      }
    } else {
      throw new Error("Lyria response audio output is empty")
    }
  }

  if (!audioStoragePath) {
    throw new Error("Audio generation failed: file path is null")
  }
  return audioStoragePath
}

// ─── Revisão da letra antes de o cliente ler ───────────────
// Um editor relê o rascunho com a entrevista ao lado e devolve a versão
// corrigida no mesmo formato. Se falhar, fica o rascunho.
async function reviewSongDraft(
  draft: SongMetadata,
  transcriptText: string,
  order: any
): Promise<SongMetadata | null> {
  try {
    const prompt = `Você é editor de letras de música brasileira. Revise a composição abaixo, feita a partir desta entrevista:
---
${transcriptText}
---
Composição (JSON):
${JSON.stringify({ title: draft.title, artistName: draft.artistName, style: draft.style, tempo: draft.tempo, vibe: draft.vibe, arrangement: draft.arrangement, lyrics: draft.lyrics, keyMemories: draft.keyMemories, dedicatedTo: draft.dedicatedTo })}

Corrija o que for preciso, sem inventar fatos que não estão na entrevista:
1. Coerência: a letra conta UMA história com começo, virada e fecho; cada verso faz sentido sozinho e na sequência. Troque versos vagos, sem sentido literal, palavras soltas e listas de objetos.
2. O refrão diz a ideia central com uma frase-gancho, em 4 versos.
3. Cantabilidade: métrica regular, rimas naturais, português do Brasil falado, sem inverter a ordem das palavras; troque palavras difíceis de pronunciar cantando.
4. Sem clichês, sem nada que soe como luto se a pessoa está viva, sem marcas, artistas ou trechos de músicas existentes.
5. Estilo e arranjo coerentes com a pessoa e a região dela; o arranjo cita instrumentos, tipo de voz e clima.
6. Tudo o que o cliente pediu sobre som (estilo, voz, instrumentos, efeitos, mudanças de ritmo) precisa estar em "style"/"arrangement". Nunca remova um instrumento pedido.
7. Mantenha as indicações de produção entre parênteses logo abaixo dos marcadores de seção; corrija só se contradisserem o pedido.
Mantenha os marcadores de seção ([Verso 1], [Refrão] etc.). Devolva APENAS o JSON com as mesmas chaves.`
    const r = await generateContentWithFallback({
      model: GEMINI_LYRICS_MODEL,
      contents: [prompt],
      config: { responseMimeType: "application/json", temperature: 0.4 }
    })
    if (r.usage) {
      await logCost({
        orderId: order.id,
        email: order.email,
        stage: "compose_lyrics",
        notes: "revisao-da-letra",
        provider: r.provider,
        inputTokens: r.usage.inputTokens ?? null,
        outputTokens: r.usage.outputTokens ?? null,
        model: r.model
      })
      await addAICost(order.email, tokensToBRL(r.provider, r.usage.inputTokens, r.usage.outputTokens, r.model))
    }
    const reviewed = parseSongMetadata(r.text || "")
    if (!reviewed?.lyrics || reviewed.lyrics.length < draft.lyrics.length * 0.5) return null
    return { ...draft, ...reviewed }
  } catch (e: any) {
    console.warn("[Compose] Revisão da letra falhou, mantendo rascunho:", e?.message?.slice(0, 200))
    return null
  }
}

// ─── Letra para o Lyria ────────────────────────────────────
// O Lyria entende marcadores de seção padrão ([Verse], [Chorus]...) e canta
// tudo o que estiver nas linhas da letra. Então: os marcadores em português
// viram os padrões, e as indicações de produção (linhas inteiras entre
// parênteses ou colchetes que não são seção) saem da letra e vão para um
// roteiro por seção no pedido de produção.
const SECTION_TAGS: [RegExp, string][] = [
  [/^intro/i, "Intro"],
  [/^verso|^verse|^estrofe/i, "Verse"],
  [/^pr[ée][- ]?refr[ãa]o|^pre[- ]?chorus/i, "Pre-Chorus"],
  [/^(final |[úu]ltimo )?(refr[ãa]o|chorus|hook)/i, "Chorus"],
  [/^ponte|^bridge/i, "Bridge"],
  [/^solo|^instrumental|^interl[úu]dio|^interlude|^break|^breque/i, "Interlude"],
  [/^outro|^sa[íi]da|^final|^encerramento|^fim\b/i, "Outro"]
]

function toSectionTag(label: string): string | null {
  const clean = label.trim()
  // "Verso 1", "Refrão Final" são seções; "Solo de violão suave" é indicação
  if (clean.length > 30 || clean.split(/\s+/).length > 3) return null
  for (const [re, tag] of SECTION_TAGS) if (re.test(clean)) return tag
  return null
}

interface PreparedLyrics {
  lyrics: string
  sectionNotes: string[]
}

function prepareLyricsForLyria(rawLyrics: string): PreparedLyrics {
  const out: string[] = []
  const sectionNotes: string[] = []
  let current = "Intro"
  let currentLabel = "Início"
  for (const rawLine of removeEmojis(rawLyrics).split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line) {
      if (out.length && out[out.length - 1] !== "") out.push("")
      continue
    }
    const bracket = line.match(/^\[(.+)\]$/)
    if (bracket) {
      // "[Verso 1: voz de criança]" é seção + indicação de produção
      const [, head, detail] = bracket[1].match(/^([^:,;]*)[:,;]?(.*)$/)!
      const tag = toSectionTag(head)
      if (tag) {
        current = tag
        currentLabel = head.trim()
        if (out.length && out[out.length - 1] !== "") out.push("")
        out.push(`[${tag}]`)
        if (detail.trim()) sectionNotes.push(`[${current}] ${currentLabel}: ${detail.trim()}`)
      } else {
        sectionNotes.push(`[${current}] ${currentLabel}: ${bracket[1].trim()}`)
      }
      continue
    }
    const paren = line.match(/^\((.+)\)$/)
    if (paren) {
      sectionNotes.push(`[${current}] ${currentLabel}: ${paren[1].trim()}`)
      continue
    }
    // parênteses no meio do verso costumam ser indicação; tira para não cantar
    const sung = line.replace(/\s*\([^)]*\)\s*/g, " ").replace(/\s{2,}/g, " ").trim()
    if (sung) out.push(sung)
  }
  return { lyrics: out.join("\n").trim(), sectionNotes }
}

// ─── Pedido de produção para o gerador de música ───────────
// Um produtor transforma estilo, arranjo, roteiro por seção e os pedidos
// do cliente num pedido detalhado na ordem que o Lyria entende melhor
// (gênero, clima, instrumentos, andamento, voz, estrutura). A letra não
// muda: é a que o cliente aprovou.
async function buildLyriaPrompt(
  metadata: SongMetadata,
  prepared: PreparedLyrics,
  order: any
): Promise<string> {
  const style = removeEmojis(metadata.style || "")
  const tempo = removeEmojis(metadata.tempo || "")
  const vibe = removeEmojis(metadata.vibe || "")
  const arrangement = removeEmojis(metadata.arrangement || "")
  const cleanLyrics = prepared.lyrics
  const notesBlock = prepared.sectionNotes.length
    ? `\n\nRoteiro por seção (siga estas mudanças nos pontos indicados):\n${prepared.sectionNotes.map((s) => `- ${s}`).join("\n")}`
    : ""
  // O que o cliente disse no chat (só as falas dele), para o produtor não
  // perder pedidos explícitos de som.
  const clientAsks = removeEmojis(
    (order?.chat_transcript || [])
      .filter((m: any) => m.sender === "user")
      .map((m: any) => String(m.text || ""))
      .join("\n")
  ).slice(-2000)
  const fallback = `Gênero: ${style}. Clima: ${vibe}. Andamento: ${tempo}.${arrangement ? ` Instrumentação e voz: ${arrangement}.` : ""} Canção cantada em português do Brasil, com dicção clara, cantando todas as palavras da letra na ordem, sem inventar versos.${notesBlock}`
  let brief = fallback
  try {
    const r = await generateContentWithFallback({
      model: GEMINI_LYRICS_MODEL,
      contents: [`Você é produtor musical brasileiro. Escreva o pedido de produção para um gerador de música com IA (Lyria) que vai gravar a letra abaixo. Escreva em português, com uma linha para cada item, nesta ordem:
Gênero: gênero e subgênero com o regionalismo certo.
Clima: emoção e energia.
Instrumentação: instrumentos principais e de base, com nomes específicos, e efeitos sonoros.
Andamento: BPM aproximado e compasso/levada.
Voz: tipo, timbre e jeito de cantar; idioma português do Brasil, dicção clara, cantar todas as palavras da letra na ordem, sem inventar versos.
Estrutura: como o arranjo se comporta em cada seção ([Intro], [Verse], [Chorus], [Bridge]...), incluindo todas as mudanças do roteiro por seção, e como termina.

Regras: todo instrumento, efeito, tipo de voz ou mudança de ritmo pedido pelo cliente ou presente no arranjo/roteiro é obrigatório e aparece com o nome exato. Não acrescente nada que contradiga o pedido. Seja específico (nada de "instrumentos variados"). Não reescreva a letra, não cite artistas nem músicas existentes. Máximo de 1200 caracteres.

Estilo: ${style}. Andamento: ${tempo}. Clima: ${vibe}.${arrangement ? ` Arranjo: ${arrangement}.` : ""}${notesBlock}
${clientAsks ? `\nO que o cliente disse na conversa (use só os pedidos sobre som):\n${clientAsks}\n` : ""}
Letra:
${cleanLyrics}

Responda só com o pedido.`],
      config: { temperature: 0.4 }
    })
    if (r.usage) {
      await logCost({
        orderId: order.id,
        email: order.email,
        stage: "compose_lyrics",
        notes: "pedido-de-producao",
        provider: r.provider,
        inputTokens: r.usage.inputTokens ?? null,
        outputTokens: r.usage.outputTokens ?? null,
        model: r.model
      })
    }
    const text = (r.text || "").trim()
    if (text.length > 80 && text.length < 2500) brief = text
  } catch (e: any) {
    console.warn("[Music Generation] Pedido de produção falhou, usando o simples:", e?.message?.slice(0, 200))
  }
  return `${brief}\n\nLyrics:\n${cleanLyrics}`
}

// ─── Draft metadata (lyrics + style) from the interview ────
// Generates the song metadata (title, artist, style, tempo, vibe, lyrics) and
// attaches a stable `seed`, `style_tags` and `instrumental_metadata`. These are
// preserved across lyric edits so that re-generating the audio keeps the exact
// same musical style/identity (consistency guardrail).
async function generateDraftMetadata(order: any): Promise<SongMetadata | null> {
  const transcriptText = (order.chat_transcript || [])
    .map((m: any) => `${m.sender === "user" ? "Cliente" : "IA"}: ${m.text}`)
    .join("\n")

  const analysisPrompt = `
Você é um compositor brasileiro profissional. Escreva uma música personalizada a partir desta entrevista:
---
${transcriptText}
---

Como compor:
1. Escolha UMA ideia central tirada da história (de preferência uma frase, mania ou cena que só essa pessoa tem) e faça a música inteira desenvolvê-la. Verso 1 apresenta a cena; Pré-Refrão prepara a virada; Refrão diz a ideia central; Verso 2 aprofunda com outra cena real; Ponte traz a virada emocional (o que essa pessoa ensinou, mudou ou significa); Refrão Final fecha.
2. Use os detalhes reais da entrevista (nomes, apelidos, frases ditas, lugares, comidas, objetos, horários), mas só os que servem à ideia central. Não liste detalhes soltos: cada verso precisa fazer sentido sozinho e na sequência.
3. O refrão tem 4 versos, é fácil de cantar junto e gira em torno de uma frase-gancho. Não é uma lista de objetos.
4. Português do Brasil coloquial, frases que uma pessoa diria de verdade. Métrica regular (versos de 6 a 10 sílabas) e rimas naturais, sem inverter a ordem das palavras para rimar.
5. Proibido: clichês ("luz da minha vida", "amor eterno", "anjo", "pra sempre no meu coração"), versos vagos ou sem sentido literal, e qualquer coisa que soe como luto ou despedida se a pessoa está viva. Nada de marcas, nomes de artistas ou trechos de músicas existentes.
6. Entre 20 e 32 versos.
7. Respeite o tom pedido: se a história é engraçada, a letra é engraçada (com humor concreto, tirado dos fatos); se é emocionante, emocione sem pieguice.
8. Som: tudo o que o cliente pediu sobre estilo, voz, instrumentos, efeitos e mudanças de ritmo é obrigatório e entra em "style" e "arrangement" com os nomes exatos dos instrumentos. Se ele não pediu nada, escolha um arranjo específico e coerente com a história e a região (não use "instrumentos variados" ou descrições genéricas).
9. Se o cliente pediu mudanças no meio da música (outro ritmo, um instrumento que entra numa parte, um solo), adapte a estrutura e coloque uma indicação curta de produção entre parênteses na linha logo abaixo do marcador da seção onde a mudança acontece, ex.: "(entra flauta transversal brincando em ritmo quebrado)". No máximo uma indicação por seção, só onde algo muda. Nunca use colchetes para nada além dos marcadores de seção.
10. Antes de responder, releia como se fosse a pessoa homenageada. Se algum verso soar genérico, confuso ou forçado, reescreva.

Retorne APENAS um objeto JSON válido (sem markdown, sem texto extra) com EXATAMENTE estas chaves em minúsculo:
{
  "title": "Título cativante (máx 5 palavras, em português)",
  "artistName": "Nome artístico virtual",
  "style": "Gênero e subgênero específicos (ex.: Rock and roll com ponte de baião; Sertanejo universitário; MPB acústica)",
  "tempo": "Lenta, Média ou Rápida, com BPM aproximado (ex.: Rápida, ~140 BPM)",
  "vibe": "Tom emocional (ex: Emocionante, Romântica)",
  "arrangement": "Arranjo em 1 ou 2 frases: instrumentos principais e de base (incluindo TODOS os que o cliente pediu), efeitos sonoros pedidos, tipo e timbre de voz, e como o som muda entre as partes (ex.: guitarra distorcida, baixo e bateria; flauta transversal faz graças nos versos; ponte em baião com berimbau e pandeiro; voz masculina rasgada)",
  "lyrics": "Letra COMPLETA estruturada em estrofes e versos. Use quebras de linha (\\n) entre os versos e quebras duplas (\\n\\n) entre as seções ([Intro], [Verso 1], [Pré-Refrão], [Refrão], [Verso 2], [Refrão Final], [Outro]). NUNCA um bloco único, sempre bem dividida. NUNCA use emojis.",
  "keyMemories": ["memória 1", "memória 2"],
  "dedicatedTo": "Nome/apelido da pessoa homenageada"
}
`

  const modelResponse = await generateContentWithFallback({
    model: GEMINI_LYRICS_MODEL,
    contents: [analysisPrompt],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          artistName: { type: Type.STRING },
          style: { type: Type.STRING },
          tempo: { type: Type.STRING },
          vibe: { type: Type.STRING },
          arrangement: { type: Type.STRING },
          lyrics: {
            type: Type.STRING,
            description:
              "Letra completa da música estruturada de forma clara em estrofes e versos, usando quebras de linha (\\n) entre os versos e quebras de linha duplas (\\n\\n) entre as seções ([Intro], [Verso 1], etc.) para que fique perfeitamente formatada em parágrafos."
          },
          keyMemories: { type: Type.ARRAY, items: { type: Type.STRING } },
          dedicatedTo: { type: Type.STRING }
        },
        required: [
          "title",
          "artistName",
          "style",
          "tempo",
          "vibe",
          "lyrics",
          "keyMemories",
          "dedicatedTo"
        ]
      }
    }
  })

  // Log the composition cost (chat/compose LLM token usage).
  if (modelResponse.usage) {
    await logCost({
      orderId: order.id,
      email: order.email,
      stage: "compose_lyrics",
      provider: modelResponse.provider || "groq",
      inputTokens: modelResponse.usage.inputTokens ?? null,
      outputTokens: modelResponse.usage.outputTokens ?? null,
      model: modelResponse.model || GROQ_CHAT_MODEL
    })
    // Contabiliza no acumulado diário (não bloqueia: usuário já pagou).
    await addAICost(
      order.email,
      tokensToBRL(
        modelResponse.provider,
        modelResponse.usage.inputTokens,
        modelResponse.usage.outputTokens,
        modelResponse.model
      )
    )
  }

  const draft = parseSongMetadata(modelResponse.text || "")
  if (!draft || !draft.lyrics) return null
  // segunda leitura: um editor corrige coerência, sentido e cantabilidade
  const base = (await reviewSongDraft(draft, transcriptText, order)) ?? draft

  return {
    ...base,
    // Stable seed + style tags preserved across lyric edits for consistency.
    seed: Math.floor(Math.random() * 1_000_000_000),
    style_tags: [base.style, base.tempo, base.vibe],
    instrumental_metadata: {
      style: base.style,
      tempo: base.tempo,
      vibe: base.vibe
    }
  }
}

async function processComposeLyrics(orderId: string) {
  let order: any = null
  try {
    const { data, error } = await supabase.from("orders").select("*").eq("id", orderId).single()
    if (error || !data) return null
    order = data

    if (order.status !== "paid") return null

    // Atomic: paid -> lyrics_review
    const { data: locked, error: lockErr } = await supabase
      .from("orders")
      .update({ status: "lyrics_review", updated_at: new Date().toISOString() })
      .eq("id", order.id)
      .eq("status", "paid")
      .select()

    if (lockErr || !locked || locked.length === 0) return null

    const metadata = await generateDraftMetadata(order)
    if (!metadata) throw new Error("Falha ao compor a letra da música.")

    await supabase
      .from("orders")
      .update({ song_metadata: metadata })
      .eq("id", order.id)

    return metadata
  } catch (error: any) {
    console.error("[Compose Lyrics] Auto-compose error:", error?.message || error)
    if (order) {
      await supabase
        .from("orders")
        .update({ status: "paid", updated_at: new Date().toISOString() })
        .eq("id", order.id)
    }
    throw error
  }
}

// ─── Compose lyrics only (post-payment draft) ──────────────
// After a successful Pix payment we do NOT generate audio immediately. We
// compose the lyrics draft, persist it and move the order to `lyrics_review`
// so the user can review/edit before we ever call Lyria.
app.post("/api/orders/:id/compose-lyrics", async (req, res) => {
  try {
    const verified = await verifySession(req, res)
    if (!verified) return

    const order = await loadOwnedOrder(
      res,
      verified,
      req.params.id,
      "id, email, user_id, status"
    )
    if (!order) return

    if (order.status !== "paid") {
      return res
        .status(400)
        .json({ error: "Pedido não está pronto para composição." })
    }

    const metadata = await processComposeLyrics(order.id)
    if (!metadata) {
       return res.status(400).json({ error: "A composição já foi iniciada por outra requisição." })
    }

    res.json({ status: "lyrics_review", song_metadata: metadata })
  } catch (error: any) {
    console.error("[Compose Lyrics] Error:", error?.message || error)
    res.status(500).json({ error: "Erro ao compor a letra. Tente novamente." })
  }
})

// ─── Generate Music ────────────────────────────────────────
app.post("/api/orders/:id/generate", async (req, res) => {
  let fetchedOrder: any = null
  let songMetadata: SongMetadata | null = null
  try {
    const verified = await verifySession(req, res)
    if (!verified) return

    const { lyrics: customLyrics, arrangement: customArrangement } = req.body

    const order = await loadOwnedOrder(res, verified, req.params.id)
    if (!order) return
    fetchedOrder = order

    // Check current status before starting generation
    if (order.status === "completed") {
      return res.json(order)
    }
    if (order.status === "processing") {
      return res
        .status(400)
        .json({ error: "A música já está sendo gerada. Por favor, aguarde." })
    }
    if (order.status === "failed") {
      return res
        .status(400)
        .json({ error: "Este pedido falhou e já foi estornado." })
    }
    if (
      order.status !== "paid" &&
      order.status !== "failed_safety" &&
      order.status !== "lyrics_review"
    ) {
      return res
        .status(400)
        .json({ error: "O pedido não está pronto para geração." })
    }

    // Set order status to processing conditionally (atomic update)
    const { data: updatedRows, error: updateError } = await supabase
      .from("orders")
      .update({ 
        status: "processing", 
        processing_started_at: new Date().toISOString(),
        updated_at: new Date().toISOString() 
      })
      .eq("id", order.id)
      .in("status", ["paid", "failed_safety", "lyrics_review"])
      .select()

    if (updateError || !updatedRows || updatedRows.length === 0) {
      return res
        .status(400)
        .json({ error: "A geração já foi iniciada por outra requisição." })
    }

    res.status(202).json({
      status: "processing",
      message: "Geração de música iniciada em segundo plano."
    })

    // Processamento Assíncrono (solto no node loop)
    setImmediate(async () => {
      try {
        // Determine metadata and lyrics
        if (
          customLyrics &&
          typeof customLyrics === "string" &&
          customLyrics.trim()
        ) {
      // Bypassing Gemini: User updated lyrics directly
      console.log(
        `[Music Generation] Bypassing Gemini. Using user-supplied edited lyrics.`
      )
      const existingMetadata = (order.song_metadata || {}) as SongMetadata
      songMetadata = {
        title: existingMetadata.title || "Minha Canção",
        artistName: existingMetadata.artistName || "DJ Virtual",
        style: existingMetadata.style || "Pop",
        tempo: existingMetadata.tempo || "Média",
        vibe: existingMetadata.vibe || "Feliz",
        arrangement:
          typeof customArrangement === "string" && customArrangement.trim()
            ? customArrangement.trim().slice(0, 300)
            : existingMetadata.arrangement,
        keyMemories: existingMetadata.keyMemories || [],
        dedicatedTo: existingMetadata.dedicatedTo || "",
        // Consistency guardrail: keep the same seed, style_tags and
        // instrumental_metadata from the initial draft so the music style
        // stays identical — only the words change.
        seed: existingMetadata.seed,
        style_tags: existingMetadata.style_tags,
        instrumental_metadata: existingMetadata.instrumental_metadata,
        lyrics: customLyrics
      }
    } else {
      // Compose lyrics + style directly from the interview transcript.
      // generateDraftMetadata also logs the composition cost.
      songMetadata = await generateDraftMetadata(order)
    }

    if (!songMetadata || !songMetadata.lyrics) {
      throw new Error("Falha ao estruturar os metadados ou letras da música.")
    }

    const audioStoragePath = await generateLyriaForOrder(order, songMetadata)

    // Cost logging: flat API cost per Lyria music generation (~R$ 0,20).
    // Sandbox/demo generations cost nothing and would inflate /admin/custos.
    if (shouldUseRealLyria(order.payment_id)) {
      await logCost({
        orderId: order.id,
        email: order.email,
        stage: "music_generation",
        provider: "lyria",
        apiCost: LYRIA_API_COST,
        model: "lyria-3-pro-preview"
      })
    }

    // Save metadata and path, set status to completed
    await supabase
      .from("orders")
      .update({
        song_metadata: songMetadata,
        audio_storage_path: audioStoragePath,
        status: "completed",
        updated_at: new Date().toISOString()
      })
      .eq("id", order.id)

    if (isRealMercadoPagoPayment(order.payment_id)) {
      await rewardReferral(order.email).catch((e) =>
        console.error("[Referral] Falha ao premiar:", e?.message || e)
      )
    }

    // Send email with download link via Brevo API
    const isProduction = process.env.NODE_ENV === "production"
    const frontendUrl =
      process.env.FRONTEND_URL ||
      process.env.APP_URL ||
      (isProduction
        ? "https://umamusica.vercel.app"
        : `http://localhost:${PORT}`)
    const apiUrl =
      process.env.API_URL ||
      process.env.APP_URL ||
      (isProduction
        ? "https://umamusica-369350924489.us-east1.run.app"
        : `http://localhost:${PORT}`)

    await sendEmailViaBrevo({
      to: order.email,
      subject: `Sua música "${songMetadata.title}" está pronta!`,
      htmlContent: `
        <div style="font-family: 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #eaeaea; border-radius: 12px;">
          <h2 style="color: #FF5A5F; text-align: center;">1Música</h2>
          <p>Olá!</p>
          <p>Sua música personalizada <strong>"${escapeHtml(songMetadata.title)}"</strong> ficou pronta!</p>
          <div style="background: #f9f9f9; padding: 16px; border-radius: 8px; margin: 20px 0; text-align: center;">
            <h3 style="margin: 0; color: #333;">${escapeHtml(songMetadata.title)}</h3>
            <p style="margin: 5px 0; color: #666; font-size: 14px;">Estilo: ${escapeHtml(songMetadata.style)} • Por: ${escapeHtml(songMetadata.artistName)}</p>
          </div>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${frontendUrl}/musica/${order.id}" style="background: #FF5A5F; color: white; padding: 14px 28px; text-decoration: none; border-radius: 8px; font-weight: bold; display: inline-block;">Ouvir e Baixar Música</a>
          </div>
          <div style="text-align: center; margin: 20px 0;">
            <a href="${apiUrl}/api/orders/${order.id}/download" style="color: #666; font-size: 13px;">Download direto do MP3 →</a>
          </div>
          ${getEmailFooterHtml()}
        </div>
      `
    })

    // Removed synchronous res.json as we already responded 202
  } catch (error: any) {
    const errorMsg = error.message || String(error)
    let errorType: "SAFETY_BLOCK" | "QUOTA_EXCEEDED" | "UNKNOWN" = "UNKNOWN"

    if (
      errorMsg.toLowerCase().includes("blocked") ||
      errorMsg.toLowerCase().includes("prohibited") ||
      errorMsg.toLowerCase().includes("safety") ||
      (error.status === 400 && errorMsg.toLowerCase().includes("input"))
    ) {
      errorType = "SAFETY_BLOCK"
    } else if (
      errorMsg.toLowerCase().includes("quota") ||
      errorMsg.toLowerCase().includes("429") ||
      errorMsg.toLowerCase().includes("limit") ||
      error.status === 429
    ) {
      errorType = "QUOTA_EXCEEDED"
    }

    const ticketId = await logErrorAndNotify(
      error,
      req,
      errorType,
      fetchedOrder?.email
    )

    if (fetchedOrder) {
      if (errorType === "SAFETY_BLOCK") {
        // If safety block: save the metadata so they can edit the lyrics, set status to failed_safety (DO NOT REFUND PIX)
        await supabase
          .from("orders")
          .update({
            status: "failed_safety",
            song_metadata: songMetadata || fetchedOrder.song_metadata,
            updated_at: new Date().toISOString()
          })
          .eq("id", fetchedOrder.id)

        return // Async early return
      }

      // For quota or unknown issues: Mark as failed and trigger standard refund process
      const { data: updatedRows, error: updateError } = await supabase
        .from("orders")
        .update({ status: "failed", updated_at: new Date().toISOString() })
        .eq("id", fetchedOrder.id)
        .eq("status", "processing")
        .select()

      if (updateError || !updatedRows || updatedRows.length === 0) {
        console.log(
          `[Refund] Order ${fetchedOrder.id} status was already updated. Skipping refund to prevent duplicates.`
        )
        return // Async early return
      }

      // A real Mercado Pago payment id is purely numeric. Everything else
      // (pay_, mock, simulated, coupon_, bonus_balance_, pending_mp_) is internal
      // and must NOT be sent to the refund API.
      const isRealPayment = isRealMercadoPagoPayment(fetchedOrder.payment_id)

      // Devolve crédito grátis ou cupom em caso de falha
      if (fetchedOrder.payment_id?.startsWith("bonus_balance_") && fetchedOrder.user_id) {
        await supabase.rpc("increment_free_songs", { p_user_id: fetchedOrder.user_id })
      } else if (fetchedOrder.payment_id?.startsWith("coupon_")) {
        await supabase.rpc("release_coupon", { p_order_id: fetchedOrder.id })
      }

      const mpToken = process.env.ML_TOKEN || process.env.ML_TOKEN_TEST

      if (isRealPayment && mpToken) {
        console.log(
          `[Refund] Processing refund for order ${fetchedOrder.id} (payment: ${fetchedOrder.payment_id})...`
        )
        try {
          const refundRes = await fetch(
            `https://api.mercadopago.com/v1/payments/${fetchedOrder.payment_id}/refunds`,
            {
              method: "POST",
              headers: {
                Authorization: `Bearer ${mpToken}`,
                "Content-Type": "application/json"
              },
              body: JSON.stringify({})
            }
          )

          if (refundRes.ok) {
            console.log(
              `[Refund] MercadoPago refund successful for payment ${fetchedOrder.payment_id}`
            )
          } else {
            const refundErrText = await refundRes.text()
            console.error(`[Refund] MercadoPago refund failed:`, refundErrText)
          }
        } catch (refundErr: any) {
          console.error(
            `[Refund] Connection error trying to refund:`,
            refundErr.message || refundErr
          )
        }
      }

      // Send email explaining the refund/cancellation via Brevo API
      const emailSubject = isRealPayment
        ? "⚠️ Estorno efetuado — Falha na geração da sua música"
        : "⚠️ Pedido cancelado — Falha na geração da sua música"

      const emailHtml = isRealPayment
        ? `
        <div style="font-family: 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #eaeaea; border-radius: 12px;">
          <h2 style="color: #FF5A5F; text-align: center;">1Música</h2>
          <h3 style="color: #dd4b39; text-align: center; margin-top: 0;">Infelizmente ocorreu um erro de processamento</h3>
          <p>Olá,</p>
          <p>Pedimos imensas desculpas. Devido a uma instabilidade temporária no nosso motor de composição de inteligência artificial, não foi possível gerar a sua canção personalizada.</p>
          <p>Para sua total segurança e conforme prometido, <strong>um estorno integral do valor pago já foi processado automaticamente</strong> de volta para a sua conta Pix no Mercado Pago.</p>
          <p>O valor deve constar na sua conta em alguns minutos (Ticket: ${ticketId.substring(0, 8)}).</p>
          <p>Se tiver qualquer dúvida, entre em contato respondendo a este e-mail ou enviando mensagem para <strong>contato@qisites.com.br</strong>.</p>
          <br/>
          ${getEmailFooterHtml()}
        </div>
      `
        : `
        <div style="font-family: 'Segoe UI', sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; border: 1px solid #eaeaea; border-radius: 12px;">
          <h2 style="color: #FF5A5F; text-align: center;">1Música</h2>
          <h3 style="color: #dd4b39; text-align: center; margin-top: 0;">Infelizmente ocorreu um erro de processamento</h3>
          <p>Olá,</p>
          <p>Pedimos imensas desculpas. Devido a uma instabilidade temporária no nosso motor de composição de inteligência artificial, não foi possível gerar a sua canção personalizada.</p>
          <p>Como este pedido foi iniciado de forma gratuita (via cupom ou testes), nenhuma cobrança foi realizada e sua compra foi cancelada com sucesso (Ticket: ${ticketId.substring(0, 8)}).</p>
          <p>Se tiver qualquer dúvida, entre em contato respondendo a este e-mail ou enviando mensagem para <strong>contato@qisites.com.br</strong>.</p>
          <br/>
          ${getEmailFooterHtml()}
        </div>
      `

      await sendEmailViaBrevo({
        to: fetchedOrder.email,
        subject: emailSubject,
        htmlContent: emailHtml
      })
    }
    }
  }) // End of setImmediate
  } catch (error: any) {
    console.error("[Generate] Initial setup error:", error)
    if (!res.headersSent) res.status(500).json({ error: "Erro ao iniciar geração." })
  }
})

// ─── Download (Signed URL — never expose Supabase directly) ─
app.get("/api/orders/:id/download", async (req, res) => {
  try {
    let verified = await authenticate(req)

    if (!verified) {
      const tokenFromQuery = (req.query.token as string | undefined) || ""
      if (tokenFromQuery) {
        const { data: tokenUser, error: tokenError } = await supabase
          .from("users")
          .select("email, status, id")
          .eq("session_token", tokenFromQuery)
          .maybeSingle()

        if (!tokenError && tokenUser && tokenUser.status === "active") {
          verified = { email: tokenUser.email, userId: tokenUser.id }
        }
      }
    }

    const { data: order, error: orderErr } = await supabase
      .from("orders")
      .select("audio_storage_path, song_metadata, status, email, user_id")
      .eq("id", req.params.id)
      .single()

    if (orderErr || !order) {
      return res.status(404).json({ error: "Música não encontrada" })
    }

    // Completed songs are publicly shareable — anyone with the link can
    // listen/download without logging in. We only verify ownership for
    // songs that are still being created.
    if (order.status !== "completed") {
      if (!verified) {
        return res
          .status(401)
          .json({ error: "Token de sessão ausente ou inválido" })
      }

      const isOwner =
        (order.user_id &&
          verified.userId &&
          order.user_id === verified.userId) ||
        order.email === verified.email.toLowerCase().trim()

      if (!isOwner) {
        return res.status(403).json({ error: "Acesso proibido" })
      }
    }

    if (!order.audio_storage_path) {
      return res.status(404).json({ error: "Arquivo de áudio não disponível" })
    }

    // Stream the audio through our own server so the Supabase URL is
    // NEVER exposed to the client. The bytes are fetched server-side using
    // the service-role key (private bucket) and piped back to the browser.
    const { data: fileData, error: dlErr } = await supabase.storage
      .from("songs")
      .download(order.audio_storage_path)

    if (dlErr || !fileData) {
      console.error("Download storage error:", dlErr)
      return res.status(500).json({ error: "Erro ao obter o áudio" })
    }

    const buffer = Buffer.from(await fileData.arrayBuffer())
    const contentType = "audio/mpeg"

    res.setHeader("Content-Type", contentType)
    res.setHeader("Accept-Ranges", "bytes")
    res.setHeader(
      "Content-Disposition",
      `inline; filename="${req.params.id}.mp3"`
    )

    // Support range requests so the <audio> element can seek.
    const range = req.headers.range
    if (range) {
      const match = /bytes=(\d+)-(\d*)/.exec(range.toString())
      const start = match ? parseInt(match[1], 10) : 0
      const end = match && match[2] ? parseInt(match[2], 10) : buffer.length - 1
      const clampedEnd = Math.min(end, buffer.length - 1)
      res.status(206)
      res.setHeader(
        "Content-Range",
        `bytes ${start}-${clampedEnd}/${buffer.length}`
      )
      res.setHeader("Content-Length", clampedEnd - start + 1)
      return res.end(buffer.subarray(start, clampedEnd + 1))
    }

    res.setHeader("Content-Length", buffer.length)
    return res.end(buffer)
  } catch (error) {
    console.error("Download Error:", error)
    res.status(500).json({ error: "Erro no download" })
  }
})

// ─── Delete Current User (Soft Delete to Trash Bin) ──────────
app.post("/api/users/me/delete", async (req, res) => {
  try {
    const verified = await verifySession(req, res)
    if (!verified) return

    const { error } = await supabase
      .from("users")
      .update({
        status: "trash",
        deleted_at: new Date().toISOString(),
        session_token: null
      })
      .eq("email", verified.email.toLowerCase().trim())

    if (error) {
      return res
        .status(400)
        .json({ error: "Erro ao agendar exclusão da conta" })
    }

    res.json({
      success: true,
      message: "Conta agendada para exclusão com sucesso."
    })
  } catch (error: any) {
    res
      .status(500)
      .json({ error: "Erro interno no servidor ao deletar usuário" })
  }
})

// ─── Update current user profile (optional name) ───────────
app.post("/api/users/me/update", async (req, res) => {
  try {
    const verified = await verifySession(req, res)
    if (!verified) return

    const { name } = req.body
    const cleanName =
      typeof name === "string" && name.trim().length <= 60 ? name.trim() : null

    const { data: updated, error } = await supabase
      .from("users")
      .update({ name: cleanName })
      .eq("email", verified.email.toLowerCase().trim())
      .select("id, email, name, referral_code, free_songs_balance")
      .single()

    if (error || !updated) {
      return res.status(500).json({ error: "Erro ao atualizar perfil" })
    }

    res.json({ success: true, user: updated })
  } catch (error: any) {
    console.error("Update profile error:", error.message || error)
    res.status(500).json({ error: "Erro ao atualizar perfil" })
  }
})

// ─── Delete Order (Soft Delete) ────────────────────────────────
app.delete("/api/orders/:id", async (req, res) => {
  try {
    const verified = await verifySession(req, res)
    if (!verified) return

    const { id } = req.params
    const { reasonCategory, reasonDetails } = req.body

    // Get order to verify ownership
    const order = await loadOwnedOrder(res, verified, id, "id, email, user_id")
    if (!order) return

    // Save feedback (required for deletion)
    await supabase.from("feedback").insert({
      user_email: verified.email.toLowerCase().trim(),
      category: "deletion",
      related_order_id: id,
      reason_category: reasonCategory || null,
      reason_details: reasonDetails || null
    })

    // Soft delete: mark status as 'deleted'
    const { error: updateError } = await supabase
      .from("orders")
      .update({ status: "deleted" })
      .eq("id", id)

    if (updateError) {
      console.error("[Delete Order] Update error:", updateError)
      return res.status(500).json({ error: "Erro ao deletar música" })
    }

    console.log(
      `[Delete Order] Order ${id} marked as deleted by ${verified.email}`
    )
    res.json({ success: true, message: "Música removida com sucesso" })
  } catch (error: any) {
    console.error("Delete Order Error:", error.message || error)
    res.status(500).json({ error: "Erro ao processar exclusão" })
  }
})

// ─── Delete Chat Transcript ──────────────────────────────────
app.delete("/api/orders/:id/chat", async (req, res) => {
  try {
    const verified = await verifySession(req, res)
    if (!verified) return

    const { id } = req.params
    const { reasonCategory, reasonDetails } = req.body

    const order = await loadOwnedOrder(res, verified, id, "id, email, user_id")
    if (!order) return

    await supabase.from("feedback").insert({
      user_email: verified.email.toLowerCase().trim(),
      category: "chat_deletion",
      related_order_id: id,
      reason_category: reasonCategory || null,
      reason_details: reasonDetails || null
    })

    const { error: updateError } = await supabase
      .from("orders")
      .update({ chat_transcript: [] })
      .eq("id", id)

    if (updateError) {
      console.error("[Delete Chat] Update error:", updateError)
      return res.status(500).json({ error: "Erro ao excluir chat" })
    }

    res.json({ success: true, message: "Chat excluído com sucesso" })
  } catch (error: any) {
    console.error("Delete Chat Error:", error.message || error)
    res.status(500).json({ error: "Erro ao processar exclusão" })
  }
})

// Daily Cleanup Cron Simulation for virtual trash (accounts deleted > 30 days ago)
async function performHardDeleteCleanup() {
  try {
    console.log("[Trash Cleanup] Running daily hard delete cleanup...")
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    // Get users in trash for more than 30 days
    const { data: usersToDelete } = await supabase
      .from("users")
      .select("id, email")
      .eq("status", "trash")
      .lte("deleted_at", thirtyDaysAgo.toISOString())

    if (usersToDelete && usersToDelete.length > 0) {
      for (const u of usersToDelete) {
        console.log(`[Trash Cleanup] Hard deleting user: ${u.email}`)

        // Delete user's songs/audios from storage first
        const { data: orders } = await supabase
          .from("orders")
          .select("id, audio_storage_path")
          .eq("email", u.email)

        if (orders) {
          for (const o of orders) {
            if (o.audio_storage_path) {
              await supabase.storage
                .from("songs")
                .remove([o.audio_storage_path])
            }
          }
        }

        // Delete user's orders
        await supabase.from("orders").delete().eq("email", u.email)

        // Delete user's OTP codes
        await supabase.from("otp_codes").delete().eq("email", u.email)

        // Finally delete the user
        await supabase.from("users").delete().eq("id", u.id)
      }
    }
    console.log("[Trash Cleanup] Cleanup finished.")
  } catch (err) {
    console.error("[Trash Cleanup] Error during cleanup:", err)
  }
}

// Run cleanup on startup and then every 24 hours
performHardDeleteCleanup()
setInterval(performHardDeleteCleanup, 24 * 60 * 60 * 1000)

// Devolve o saldo ou o cupom de um pedido que falhou (Pix é tratado à mão)
async function returnFreeSong(order: any) {
  if (order.payment_id?.startsWith("bonus_balance_") && order.user_id) {
    await supabase.rpc("increment_free_songs", { p_user_id: order.user_id })
  } else if (order.payment_id?.startsWith("coupon_")) {
    await supabase.rpc("release_coupon", { p_order_id: order.id })
  }
}

// ============================================================
// RETOMADA: letra interrompida no meio (deploy ou queda do servidor)
// ============================================================
// Enquanto a letra é escrita o pedido fica em `lyrics_review` sem
// song_metadata. Compor leva cerca de 1 min; passou de 3, quem compunha morreu.
const COMPOSE_STUCK_MS = 3 * 60 * 1000
const COMPOSE_MAX_RETRIES = 3

async function resumeStuckCompositions() {
  try {
    const { data: stuck, error } = await supabase
      .from("orders")
      .select("*")
      .eq("status", "lyrics_review")
      .is("song_metadata", null)
      .lt("updated_at", new Date(Date.now() - COMPOSE_STUCK_MS).toISOString())
    if (error) throw error

    for (const order of stuck || []) {
      const attempts = order.attempts || 0
      const giveUp = attempts >= COMPOSE_MAX_RETRIES
      // O filtro por updated_at é a trava: só uma instância pega o pedido
      const { data: locked } = await supabase
        .from("orders")
        .update({
          ...(giveUp ? { status: "failed" } : { attempts: attempts + 1 }),
          updated_at: new Date().toISOString()
        })
        .eq("id", order.id)
        .eq("status", "lyrics_review")
        .is("song_metadata", null)
        .eq("updated_at", order.updated_at)
        .select("id")
      if (!locked || locked.length === 0) continue

      if (giveUp) {
        await returnFreeSong(order)
        await sendAdminAlert({
          subject: "[Retomada] Pedido sem letra marcado como failed",
          alertHeader: "A composição da letra falhou várias vezes",
          alertColor: "#dd4b39",
          bodyHtml: `<p>O pedido <code>${escapeHtml(order.id)}</code> ficou sem letra depois de ${COMPOSE_MAX_RETRIES} retomadas. Saldo ou cupom já devolvido, quando aplicável; Pix precisa de estorno manual.</p>`
        }).catch((e) => console.error("[Retomada] Alerta falhou:", e?.message || e))
        continue
      }

      console.log(`[Retomada] Recompondo a letra do pedido ${order.id} (tentativa ${attempts + 1})`)
      try {
        const metadata = await generateDraftMetadata(order)
        if (!metadata) throw new Error("letra vazia")
        await supabase
          .from("orders")
          .update({ song_metadata: metadata, attempts: 0 })
          .eq("id", order.id)
          .eq("status", "lyrics_review")
          .is("song_metadata", null)
      } catch (e: any) {
        // fica como está: a próxima rodada tenta de novo
        console.error(`[Retomada] Pedido ${order.id} falhou:`, e?.message || e)
      }
    }
  } catch (err: any) {
    console.error("[Retomada] Erro:", err?.message || err)
  }
}

resumeStuckCompositions()
setInterval(resumeStuckCompositions, 60 * 1000)

// ============================================================
// REAPER: Clean up stuck processing orders
// ============================================================
async function performProcessingReaper() {
  try {
    console.log("[Reaper] Checking for stuck orders in 'processing' state...");
    const tenMinsAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();

    const { data: stuckOrders } = await supabase
      .from("orders")
      .select("id, attempts, payment_id, user_id")
      .eq("status", "processing")
      .lt("processing_started_at", tenMinsAgo);

    if (!stuckOrders || stuckOrders.length === 0) return;

    const failedOrderIds: string[] = []

    for (const order of stuckOrders) {
      const attempts = order.attempts || 0;
      if (attempts >= 3) {
        console.log(`[Reaper] Order ${order.id} stuck and max attempts reached. Marking as failed.`);
        await supabase
          .from("orders")
          .update({ status: "failed", updated_at: new Date().toISOString() })
          .eq("id", order.id);
        failedOrderIds.push(order.id)
        await returnFreeSong(order)
      } else {
        console.log(`[Reaper] Order ${order.id} stuck. Reverting to lyrics_review (attempt ${attempts + 1}).`);
        await supabase
          .from("orders")
          .update({
            status: "lyrics_review",
            processing_started_at: null,
            attempts: attempts + 1,
            updated_at: new Date().toISOString()
          })
          .eq("id", order.id);
      }
    }

    // P2.5: um pedido travado em `processing` por >10min é sempre anômalo
    // (timeout, deploy, ou pause noturno pegando o request no meio) —
    // avisar o admin em vez de só deixar no console do Railway.
    if (failedOrderIds.length > 0) {
      await sendAdminAlert({
        subject: `[Reaper] ${failedOrderIds.length} pedido(s) travado(s) marcado(s) como failed`,
        alertHeader: "Pedidos presos em 'processing' esgotaram as tentativas",
        alertColor: "#dd4b39",
        bodyHtml: `
          <p>Os pedidos abaixo ficaram presos em <code>processing</code> por mais de 10 minutos, 3 vezes seguidas, e foram marcados como <code>failed</code> (crédito/cupom já devolvido quando aplicável):</p>
          <ul>${failedOrderIds.map((id) => `<li><code>${escapeHtml(id)}</code></li>`).join("")}</ul>
          <p>Verifique os logs do Railway em torno desses horários — normalmente indica timeout na Lyria, deploy no meio da geração, ou a pausa noturna pegando um request em andamento.</p>
        `
      }).catch((e) => console.error("[Reaper] Alert email failed:", e?.message || e))
    }
  } catch (err) {
    console.error("[Reaper] Error:", err)
  }
}

// Run reaper on startup and then every 5 minutes
performProcessingReaper()
setInterval(performProcessingReaper, 5 * 60 * 1000)

// ============================================================
// FAILURE RATE MONITOR (P2.5 observability)
// ============================================================
// Watches the last 24h of orders and alerts (once per day) if the share
// that ended up `failed` crosses a threshold — a signal that something
// systemic broke (Lyria quota, MercadoPago, a bad deploy), not just the
// occasional stuck order the reaper above already handles.
const FAILURE_RATE_ALERT_THRESHOLD = Number(
  process.env.FAILURE_RATE_ALERT_THRESHOLD || "0.2"
)
const FAILURE_RATE_MIN_SAMPLE = 5
let lastFailureRateAlertDay = ""

async function checkDailyFailureRate() {
  try {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
    const { data: recentOrders, error } = await supabase
      .from("orders")
      .select("status")
      .gte("created_at", since)

    if (error || !recentOrders || recentOrders.length < FAILURE_RATE_MIN_SAMPLE) {
      return
    }

    const failedCount = recentOrders.filter((o) => o.status === "failed").length
    const rate = failedCount / recentOrders.length
    if (rate < FAILURE_RATE_ALERT_THRESHOLD) return

    const today = new Date().toISOString().slice(0, 10)
    if (lastFailureRateAlertDay === today) return // no máximo 1 alerta/dia
    lastFailureRateAlertDay = today

    await sendAdminAlert({
      subject: `[Alerta] Taxa de falha de ${(rate * 100).toFixed(0)}% nas últimas 24h`,
      alertHeader: "Taxa de pedidos falhados acima do normal",
      alertColor: "#e91e63",
      bodyHtml: `
        <p><strong>${failedCount}</strong> de <strong>${recentOrders.length}</strong> pedidos das últimas 24h terminaram como <code>failed</code> (${(rate * 100).toFixed(1)}%, limite configurado: ${(FAILURE_RATE_ALERT_THRESHOLD * 100).toFixed(0)}%).</p>
        <p>Confira o funil em <code>/admin/custos</code> e os logs do Railway — pode ser cota da Lyria/Gemini esgotada, MercadoPago fora do ar, ou uma regressão no último deploy.</p>
      `
    })
  } catch (err: any) {
    console.error("[FailureRateMonitor] Error:", err?.message || err)
  }
}

checkDailyFailureRate()
setInterval(checkDailyFailureRate, 30 * 60 * 1000)

// Reconcile pending payments on boot too — covers webhooks missed while
// the service was asleep or restarting (Render free tier).
reconcilePendingPayments().catch((e) =>
  console.error("[Reconcile] Startup run failed:", e?.message || e)
)
reconcileReferralRewards().catch((e) =>
  console.error("[Referral] Startup run failed:", e?.message || e)
)

// ============================================================
// GLOBAL ERROR HANDLER (P2.5 observability)
// ============================================================
// Catches anything a route forwards via next(err) instead of handling
// itself, so it still gets a ticket + admin e-mail via logErrorAndNotify
// instead of just a console.error swallowed by the Railway logs.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: any, req: express.Request, res: express.Response, _next: express.NextFunction) => {
  // Erro de quem chamou (JSON quebrado, origem bloqueada, corpo grande) não
  // vira alerta: senão qualquer pessoa gasta a cota de e-mail.
  const status = err?.status || err?.statusCode
  if (status >= 400 && status < 500) {
    console.warn(`[ClientError] ${status} ${req.method} ${req.path}: ${err.message}`)
    if (!res.headersSent) res.status(status).json({ error: "Requisição inválida." })
    return
  }
  logErrorAndNotify(err, req, "UNKNOWN", (req as any).userEmail || null).catch(
    (e) => console.error("[GlobalErrorHandler] logErrorAndNotify failed:", e)
  )
  if (!res.headersSent) {
    res.status(500).json({ error: "Erro interno no servidor." })
  }
})

// ============================================================
// VITE DEV / PRODUCTION SERVING
// ============================================================

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer } = await import("vite")
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: "spa"
    })
    app.use(vite.middlewares)
  } else {
    const distPath = path.join(process.cwd(), "dist")
    app.use("/assets", express.static(path.join(process.cwd(), "assets")))
    // No Render só a API é buildada (o frontend fica na Vercel). Sem o
    // index.html, não servimos o dist/ — senão o server.cjs ficaria público.
    if (fs.existsSync(path.join(distPath, "index.html"))) {
      app.use(express.static(distPath))
      app.get("*", (req, res) => {
        res.sendFile(path.join(distPath, "index.html"))
      })
    }
  }

  const server = http.createServer(app)

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`1Música server running on http://localhost:${PORT}`)
  })
}

startServer()
