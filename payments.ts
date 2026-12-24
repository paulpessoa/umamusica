// Pagamentos com Pix (Mercado Pago). Cada Pix tem uma linha na tabela `payments`
// com o valor cobrado: receita e conferência não dependem mais da data do pedido.
// Banco, fetch e alerta entram por parâmetro para o teste rodar sem rede.
import type { SupabaseClient } from "@supabase/supabase-js"
import { priceAt } from "./src/types.js"

const MP_API = "https://api.mercadopago.com/v1/payments"

// Um id de pagamento real do Mercado Pago só tem dígitos. O resto (pay_,
// simulated_, coupon_, bonus_balance_, pending_mp_) é interno.
export function isRealMercadoPagoPayment(paymentId?: string | null): boolean {
  return !!paymentId && /^\d+$/.test(paymentId)
}

interface PaymentsDeps {
  db: Pick<SupabaseClient, "from">
  mpToken: () => string | undefined
  /** Chamado uma vez, quando o pedido passa a pago. */
  onOrderPaid: (orderId: string) => void
  alertAdmin: (title: string, lines: string[]) => Promise<void>
  fetch?: typeof fetch
}

export function createPayments(deps: PaymentsDeps) {
  const { db } = deps
  const http: typeof fetch = deps.fetch || ((url, init) => fetch(url, init))

  const warnAdmin = (title: string, lines: string[]) =>
    void deps.alertAdmin(title, lines).catch((e: any) =>
      console.error("[Payments] Alerta não enviado:", e?.message || e)
    )

  // Dois cliques recebem o mesmo Pix do Mercado Pago: repetição não é erro.
  async function insertPayment(row: Record<string, unknown>): Promise<boolean> {
    const { error } = await db.from("payments").insert(row)
    if (error && error.code !== "23505") {
      console.error(`[Payments] Falha ao registrar o Pix ${row.id}:`, error.message)
    }
    return !error
  }

  /** Pix gerado. Se o registro falhar, a venda continua: a confirmação recria a linha. */
  async function recordPix(paymentId: string, orderId: string, amount: number): Promise<void> {
    await insertPayment({ id: paymentId, order_id: orderId, amount, status: "pending" })
  }

  /** Muda o status só se ainda estiver em `from`. Devolve true para quem mudou. */
  async function moveStatus(
    paymentId: string,
    from: string[],
    changes: Record<string, unknown>
  ): Promise<boolean> {
    const { data, error } = await db
      .from("payments")
      .update(changes)
      .eq("id", paymentId)
      .in("status", from)
      .select("id")
    if (error) console.error(`[Payments] Falha ao atualizar o Pix ${paymentId}:`, error.message)
    return !!data?.length
  }

  const markRefunded = (paymentId: string) =>
    moveStatus(paymentId, ["pending", "approved", "mismatch"], {
      status: "refunded",
      refunded_at: new Date().toISOString()
    })

  /**
   * Confere o Pix no Mercado Pago e, se aprovado, libera o pedido. Usada pelo
   * webhook, pela tela de pagamento e pela reconciliação, então pode repetir:
   * a letra só começa para quem tirou o pedido de `pending_payment`.
   * Devolve true quando o pedido está pago por este Pix.
   */
  async function settle(paymentId: string, logPrefix: string): Promise<boolean> {
    const token = deps.mpToken()
    // O id do webhook vem de fora: só dígitos entram na URL e no banco.
    if (!token || !isRealMercadoPagoPayment(String(paymentId))) return false

    const res = await http(`${MP_API}/${paymentId}`, {
      headers: { Authorization: `Bearer ${token}` }
    })
    if (!res.ok) return false
    const payment: any = await res.json()
    const id = String(payment.id ?? paymentId)

    if (payment.status === "refunded" || payment.status === "charged_back") {
      await markRefunded(id)
      return false
    }
    const orderId = payment.external_reference
    if (payment.status !== "approved" || !orderId) return false

    const [{ data: row, error: rowError }, { data: order }] = await Promise.all([
      db.from("payments").select("amount, status").eq("id", id).maybeSingle(),
      db.from("orders").select("status, payment_id").eq("id", orderId).maybeSingle()
    ])
    if (rowError) console.error(`${logPrefix} Falha ao ler o Pix ${id}:`, rowError.message)
    if (!row && !order) return false // Pix de outro sistema na mesma conta
    // Valor divergente espera decisão do admin; estornado não volta a valer.
    if (row?.status === "mismatch" || row?.status === "refunded") return false

    // Sem linha (Pix de antes da tabela, ou registro que falhou): vale o preço
    // de quando ele foi criado, com folga de relógio.
    const paid = Number(payment.transaction_amount)
    const expected = row
      ? Number(row.amount)
      : priceAt(Date.parse(payment.date_created) - 5 * 60 * 1000)
    const now = new Date().toISOString()
    const newRow = { id, order_id: orderId, amount: paid, created_at: payment.date_created || now }

    if (!(paid >= expected)) {
      const first = row
        ? await moveStatus(id, ["pending"], { status: "mismatch" })
        : await insertPayment({ ...newRow, status: "mismatch" })
      if (first) {
        warnAdmin("Pix pago com valor diferente do cobrado", [
          `Pedido: ${orderId}`,
          `Pix: ${id}`,
          `Cobrado: R$ ${expected.toFixed(2)}. Pago: R$ ${paid.toFixed(2)}`,
          "A música não foi liberada. Confira no Mercado Pago e estorne ou libere à mão."
        ])
      }
      return false
    }

    const approved = { status: "approved", approved_at: payment.date_approved || now }
    const firstApproval = row
      ? await moveStatus(id, ["pending"], approved)
      : await insertPayment({ ...newRow, ...approved })

    // payment_id vira o Pix que foi pago de fato: a pessoa pode ter pago um QR
    // que já tinha sido trocado, e o estorno usa este campo.
    const { data: updated, error: orderError } = await db
      .from("orders")
      .update({ status: "paid", payment_id: id, updated_at: now })
      .eq("id", orderId)
      .eq("status", "pending_payment")
      .select("id")
    if (orderError) {
      console.error(`${logPrefix} Falha ao liberar o pedido ${orderId}:`, orderError.message)
      return false
    }
    if (updated?.length) {
      console.log(`${logPrefix} Order ${orderId} paid! Starting composition...`)
      deps.onOrderPaid(orderId)
      return true
    }

    // O pedido já tinha saído de "aguardando": outra confirmação deste mesmo Pix
    // (normal) ou dinheiro recebido a mais (cupom, saldo, outro Pix, pedido apagado).
    const { data: current, error: currentError } = await db
      .from("orders")
      .select("status, payment_id")
      .eq("id", orderId)
      .maybeSingle()
    if (current?.payment_id === id) return true
    if (firstApproval && !currentError) {
      warnAdmin("Pix pago para um pedido que não esperava pagamento", [
        `Pedido: ${orderId} (${current ? `status ${current.status}` : "apagado"})`,
        `Pix: ${id}, R$ ${paid.toFixed(2)}`,
        "Confira no Mercado Pago se é o caso de estornar."
      ])
    }
    return false
  }

  /** Estorno total. Se falhar, o admin é avisado para fazer à mão. */
  async function refund(paymentId: string, orderId: string): Promise<boolean> {
    let reason = "token do Mercado Pago ausente"
    const token = deps.mpToken()
    if (token) {
      try {
        const res = await http(`${MP_API}/${paymentId}/refunds`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            "X-Idempotency-Key": `refund:${paymentId}`
          },
          body: JSON.stringify({})
        })
        const body = await res.text()
        let status: string | undefined
        try {
          status = JSON.parse(body)?.status
        } catch {
          // resposta sem JSON: vale o código HTTP
        }
        if (res.ok && status !== "rejected" && status !== "cancelled") {
          // Em análise, a venda só sai da receita quando o webhook confirmar.
          if (status !== "in_process" && status !== "authorized") await markRefunded(paymentId)
          console.log(`[Refund] MercadoPago refund ${status || "ok"} for payment ${paymentId}`)
          return true
        }
        reason = status ? `estorno ${status}` : `resposta ${res.status}`
        console.error("[Refund] MercadoPago refund failed:", body)
      } catch (e: any) {
        reason = "sem conexão com o Mercado Pago"
        console.error("[Refund] Connection error trying to refund:", e?.message || e)
      }
    }
    warnAdmin("Estorno automático falhou", [
      `Pedido: ${orderId}`,
      `Pix: ${paymentId}`,
      `Motivo: ${reason}`,
      "O cliente recebeu o e-mail de estorno. Faça o estorno no painel do Mercado Pago."
    ])
    return false
  }

  return { recordPix, settle, refund }
}
