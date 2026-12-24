// Quem abre, lê e ouve uma música pronta. Rodar: npm run test:server
import assert from "node:assert/strict"
import { test } from "node:test"
import { audioPath, canDownload, ownsOrder, songView, type SongOrder } from "../access"

const SECRET = "segredo-de-teste"
const DAY = 24 * 60 * 60 * 1000
const DELIVERED = Date.parse("2027-02-01T12:00:00Z")
const song = (plan: string | null, extra: Partial<SongOrder> = {}): SongOrder => ({
  id: "o1", status: "completed", plan, audio_storage_path: "pasta/o1.mp3",
  song_metadata: { title: "Exemplo", lyrics: "letra inteira" } as any,
  created_at: "2027-01-01T12:00:00Z", updated_at: new Date(DELIVERED).toISOString(), ...extra
})
const link = (o: SongOrder, now = DELIVERED) =>
  Object.fromEntries(new URL(`http://x${audioPath(o, SECRET, now)}`).searchParams)

for (const plan of [null, "completa"]) {
  test(`plano ${plan}: aberta para qualquer pessoa, sem prazo`, () => {
    const later = DELIVERED + 400 * DAY
    const view = songView(song(plan), false, SECRET, later)!
    assert.equal(view.song_metadata!.lyrics, "letra inteira")
    assert.equal(view.audioUrl, "/api/orders/o1/download")
    assert.equal(view.canShare, true)
    assert.equal(view.isOwner, false)
    assert.equal(canDownload(song(plan), false, {}, SECRET, later), "ok")
  })
}

for (const plan of ["entrada", "plano-que-nao-existe", undefined as any]) {
  test(`plano ${plan}: só o dono abre, sem letra e sem compartilhar`, () => {
    assert.equal(songView(song(plan), false, SECRET, DELIVERED), null)
    assert.equal(canDownload(song(plan), false, {}, SECRET, DELIVERED), "private")
    const view = songView(song(plan), true, SECRET, DELIVERED)!
    assert.equal(view.song_metadata!.lyrics, "")
    assert.equal(view.song_metadata!.title, "Exemplo")
    assert.equal(view.canShare, false)
    assert.equal(view.hasAudio, true)
    assert.ok(!JSON.stringify(view).includes("letra inteira"))
    assert.ok(!JSON.stringify(view).includes("pasta/o1.mp3"))
    assert.equal(canDownload(song(plan), true, {}, SECRET, DELIVERED), "ok")
  })
}

test("link assinado toca sem login até o fim do prazo, contado da entrega", () => {
  const o = song("entrada")
  const q = link(o)
  assert.equal(canDownload(o, false, q, SECRET, DELIVERED + 29 * DAY), "ok")
  assert.equal(canDownload(o, false, q, SECRET, DELIVERED + 31 * DAY), "private")
})

test("depois do prazo o dono vê a música, mas sem áudio", () => {
  const o = song("entrada")
  const late = DELIVERED + 31 * DAY
  const view = songView(o, true, SECRET, late)!
  assert.equal(view.audioUrl, null)
  assert.equal(view.hasAudio, false)
  assert.equal(canDownload(o, true, {}, SECRET, late), "expired")
})

test("link adulterado, de outra música ou com outro segredo não vale", () => {
  const o = song("entrada")
  const q = link(o)
  const no = (query: any, order = o, secret = SECRET) =>
    assert.equal(canDownload(order, false, query, secret, DELIVERED), "private")
  no({ ...q, exp: String(Number(q.exp) + DAY) })
  no({ ...q, sig: q.sig.replace(/^./, q.sig[0] === "0" ? "1" : "0") })
  no({ ...q, sig: "x" })
  no({ exp: [q.exp], sig: [q.sig] })
  no({ exp: q.exp })
  no(q, song("entrada", { id: "o2" }))
  no(q, o, "outro")
  no(q, o, "")
})

test("subir de plano abre a música na hora", () => {
  assert.equal(songView(song("completa"), false, SECRET, DELIVERED + 90 * DAY)!.hasAudio, true)
})

test("dono: pela conta ou pelo e-mail do pedido antigo", () => {
  const who = { userId: "u1", email: " Pessoa@Exemplo.test " }
  assert.equal(ownsOrder({ user_id: "u1", email: "outro@x.test" }, who), true)
  assert.equal(ownsOrder({ user_id: null, email: "pessoa@exemplo.test" }, who), true)
  assert.equal(ownsOrder({ user_id: "u2", email: "outro@x.test" }, who), false)
  assert.equal(ownsOrder({ user_id: null, email: null }, { userId: null, email: "" }), false)
  assert.equal(ownsOrder({ user_id: "u1", email: "x" }, null), false)
})
