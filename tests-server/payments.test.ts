// Confirmação, registro e estorno do Pix, sem rede nem banco.
// Rodar: npm run test:server
import assert from "node:assert/strict"
import { beforeEach, test } from "node:test"
import { createPayments } from "../payments"
import { PRICE_CHANGE_AT, PROMO_PRICE, REGULAR_PRICE } from "../src/types.js"

type Row = Record<string, any>

// Imita só o que payments.ts usa do supabase-js, inclusive devolver o erro em
// vez de lançar.
function fakeDb(tables: Record<string, Row[]>, broken: Set<string>) {
  return {
    from(table: string) {
      const filters: ((r: Row) => boolean)[] = []
      let action: "select" | "update" | "insert" = "select"
      let payload: Row = {}
      let single = false
      const run = async () => {
        if (broken.has(`${table}:${action}`)) return { data: null, error: { code: "XX000", message: "banco fora" } }
        const rows = tables[table]
        if (action === "insert") {
          if (rows.some((r) => r.id === payload.id)) return { data: null, error: { code: "23505", message: "duplicado" } }
          rows.push({ ...payload })
          return { data: null, error: null }
        }
        const found = rows.filter((r) => filters.every((f) => f(r)))
        if (action === "update") found.forEach((r) => Object.assign(r, payload))
        return { data: single ? (found[0] ? { ...found[0] } : null) : found.map((r) => ({ ...r })), error: null }
      }
      const query: any = {
        select: () => query,
        insert: (row: Row) => ((action = "insert"), (payload = row), query),
        update: (row: Row) => ((action = "update"), (payload = row), query),
        eq: (col: string, v: any) => (filters.push((r) => r[col] === v), query),
        in: (col: string, vs: any[]) => (filters.push((r) => vs.includes(r[col])), query),
        maybeSingle: () => ((single = true), query),
        then: (ok: any, fail: any) => run().then(ok, fail)
      }
      return query
    }
  } as any
}

let orders: Row[], rows: Row[], mp: Record<string, Row>
let composed: string[], alerts: { title: string; lines: string[] }[]
let calls: { url: string; init: any }[], broken: Set<string>, refundStatus: number, refundBody: Row
let pay: ReturnType<typeof createPayments>

const at = (hours: number) => new Date(Date.parse(PRICE_CHANGE_AT) + hours * 3600_000).toISOString()
const BEFORE = at(-4)
const AFTER = at(10)

const mpPix = (id: string, amount: number, extra: Row = {}) => {
  mp[id] = {
    id: Number(id), status: "approved", transaction_amount: amount,
    external_reference: "o1", date_created: AFTER, date_approved: AFTER, ...extra
  }
}

beforeEach(() => {
  orders = [{ id: "o1", status: "pending_payment", payment_id: "111" }]
  rows = []
  mp = {}
  composed = []
  alerts = []
  calls = []
  broken = new Set()
  refundStatus = 201
  refundBody = { status: "approved" }
  pay = createPayments({
    db: fakeDb({ orders, payments: rows }, broken),
    mpToken: () => "token-de-teste",
    onOrderPaid: (id) => composed.push(id),
    alertAdmin: async (title, lines) => void alerts.push({ title, lines }),
    fetch: (async (url: string, init: any) => {
      calls.push({ url, init })
      if (url.endsWith("/refunds")) return Response.json(refundBody, { status: refundStatus })
      const found = mp[url.split("/").pop()!.split("?")[0]]
      return found ? Response.json(found) : new Response("", { status: 404 })
    }) as any
  })
})

test("Pix aprovado libera o pedido, registra a venda e começa a letra uma vez", async () => {
  await pay.recordPix("111", "o1", REGULAR_PRICE)
  mpPix("111", REGULAR_PRICE)
  assert.equal(await pay.settle("111", "[t]"), true)
  assert.equal(orders[0].status, "paid")
  assert.equal(rows[0].status, "approved")
  assert.equal(rows[0].approved_at, AFTER)
  // webhook repetido e tela consultando de novo
  assert.equal(await pay.settle("111", "[t]"), true)
  assert.deepEqual(composed, ["o1"])
  assert.equal(rows.length, 1)
  assert.equal(alerts.length, 0)
})

test("webhook e tela ao mesmo tempo não duplicam letra, venda nem alerta", async () => {
  mpPix("111", REGULAR_PRICE)
  await Promise.all([1, 2, 3, 4].map(() => pay.settle("111", "[t]")))
  assert.deepEqual(composed, ["o1"])
  assert.equal(rows.length, 1)
  assert.equal(alerts.length, 0)
})

test("Pix ainda não pago não muda nada", async () => {
  mpPix("111", REGULAR_PRICE, { status: "pending" })
  assert.equal(await pay.settle("111", "[t]"), false)
  assert.equal(orders[0].status, "pending_payment")
  assert.equal(rows.length, 0)
})

test("Pix sem registro (de antes da tabela) é aceito e registrado", async () => {
  mpPix("111", REGULAR_PRICE)
  assert.equal(await pay.settle("111", "[t]"), true)
  assert.equal(rows[0].amount, REGULAR_PRICE)
  assert.equal(rows[0].status, "approved")
})

test("Pix no preço antigo criado antes da virada e pago depois é aceito", async () => {
  mpPix("111", PROMO_PRICE, { date_created: BEFORE })
  assert.equal(await pay.settle("111", "[t]"), true)
  assert.equal(rows[0].amount, PROMO_PRICE)
})

for (const recorded of [true, false]) {
  test(`valor menor não libera e avisa uma vez (${recorded ? "com" : "sem"} registro)`, async () => {
    if (recorded) await pay.recordPix("111", "o1", REGULAR_PRICE)
    mpPix("111", PROMO_PRICE)
    assert.equal(await pay.settle("111", "[t]"), false)
    assert.equal(await pay.settle("111", "[t]"), false)
    assert.equal(orders[0].status, "pending_payment")
    assert.equal(rows[0].status, "mismatch")
    assert.equal(alerts.length, 1)
    assert.deepEqual(composed, [])
  })
}

test("QR antigo pago depois da troca: o pedido guarda o Pix que foi pago", async () => {
  await pay.recordPix("111", "o1", REGULAR_PRICE)
  await pay.recordPix("222", "o1", REGULAR_PRICE)
  orders[0].payment_id = "222"
  mpPix("111", REGULAR_PRICE)
  assert.equal(await pay.settle("111", "[t]"), true)
  assert.equal(orders[0].payment_id, "111")
  // o segundo também foi pago: dinheiro a mais, avisa e não refaz a letra
  mpPix("222", REGULAR_PRICE)
  assert.equal(await pay.settle("222", "[t]"), false)
  assert.equal(await pay.settle("222", "[t]"), false)
  assert.equal(orders[0].payment_id, "111")
  assert.equal(alerts.length, 1)
  assert.deepEqual(composed, ["o1"])
})

test("cupom usado antes do Pix cair: mantém o cupom e avisa", async () => {
  await pay.recordPix("111", "o1", REGULAR_PRICE)
  Object.assign(orders[0], { status: "completed", payment_id: "coupon_X_abc" })
  mpPix("111", REGULAR_PRICE)
  assert.equal(await pay.settle("111", "[t]"), false)
  assert.equal(orders[0].payment_id, "coupon_X_abc")
  assert.equal(alerts.length, 1)
  assert.deepEqual(composed, [])
})

test("falha na tabela payments não segura a venda", async () => {
  broken = broken.add("payments:insert").add("payments:select").add("payments:update")
  await pay.recordPix("111", "o1", REGULAR_PRICE)
  mpPix("111", REGULAR_PRICE)
  assert.equal(await pay.settle("111", "[t]"), true)
  assert.deepEqual(composed, ["o1"])
})

test("falha ao liberar o pedido é refeita na próxima consulta", async () => {
  await pay.recordPix("111", "o1", REGULAR_PRICE)
  mpPix("111", REGULAR_PRICE)
  broken.add("orders:update")
  assert.equal(await pay.settle("111", "[t]"), false)
  assert.equal(alerts.length, 0)
  broken.clear()
  assert.equal(await pay.settle("111", "[t]"), true)
  assert.deepEqual(composed, ["o1"])
})

test("id adulterado no webhook é ignorado", async () => {
  mpPix("111", REGULAR_PRICE)
  for (const id of ["111?x=1", "111/refunds", "../111", "abc"]) {
    assert.equal(await pay.settle(id, "[t]"), false)
  }
  assert.equal(calls.length, 0)
  assert.equal(rows.length, 0)
})

test("Pix de outro sistema na mesma conta não gera registro nem alerta", async () => {
  mpPix("999", 50, { external_reference: "outra-loja" })
  assert.equal(await pay.settle("999", "[t]"), false)
  assert.equal(rows.length, 0)
  assert.equal(alerts.length, 0)
})

test("estorno automático envia a chave exigida e marca a venda", async () => {
  await pay.recordPix("111", "o1", REGULAR_PRICE)
  rows[0].status = "approved"
  assert.equal(await pay.refund("111", "o1"), true)
  assert.equal(calls[0].init.headers["X-Idempotency-Key"], "refund:111")
  assert.equal(rows[0].status, "refunded")
  assert.equal(alerts.length, 0)
})

test("estorno recusado avisa o admin e a venda continua contando", async () => {
  await pay.recordPix("111", "o1", REGULAR_PRICE)
  rows[0].status = "approved"
  refundStatus = 400
  refundBody = { message: "erro" }
  assert.equal(await pay.refund("111", "o1"), false)
  assert.equal(rows[0].status, "approved")
  assert.equal(alerts.length, 1)
})

for (const status of ["rejected", "cancelled"]) {
  test(`estorno respondido como ${status} avisa o admin`, async () => {
    await pay.recordPix("111", "o1", REGULAR_PRICE)
    rows[0].status = "approved"
    refundBody = { status }
    assert.equal(await pay.refund("111", "o1"), false)
    assert.equal(rows[0].status, "approved")
    assert.equal(alerts.length, 1)
  })
}

test("estorno em análise não avisa e só sai da receita quando confirmado", async () => {
  await pay.recordPix("111", "o1", REGULAR_PRICE)
  rows[0].status = "approved"
  refundBody = { status: "in_process" }
  assert.equal(await pay.refund("111", "o1"), true)
  assert.equal(rows[0].status, "approved")
  assert.equal(alerts.length, 0)
  mpPix("111", REGULAR_PRICE, { status: "refunded" })
  await pay.settle("111", "[t]")
  assert.equal(rows[0].status, "refunded")
})

test("estorno feito no painel do Mercado Pago tira a venda da receita", async () => {
  await pay.recordPix("111", "o1", REGULAR_PRICE)
  mpPix("111", REGULAR_PRICE)
  await pay.settle("111", "[t]")
  mpPix("111", REGULAR_PRICE, { status: "refunded" })
  assert.equal(await pay.settle("111", "[t]"), false)
  assert.equal(rows[0].status, "refunded")
  assert.deepEqual(composed, ["o1"])
})
