import assert from "node:assert/strict"
import { test } from "node:test"
import { songReadyEmail } from "../email-templates"
import { deliverSong, MAX_ATTACHMENT_BYTES, songFileName, type SendResult } from "../song-delivery"

const audio = Buffer.from("ID3 música")

// Responde na ordem dada e guarda o que foi enviado (true = com anexo).
function fake(...answers: (SendResult | Error)[]) {
  const sent: boolean[] = []
  const waits: number[] = []
  const attachments: any[] = []
  return {
    sent,
    waits,
    attachments,
    deps: {
      send: async ({ attachment }: any) => {
        sent.push(!!attachment)
        attachments.push(attachment)
        const answer = answers[Math.min(sent.length, answers.length) - 1]
        if (answer instanceof Error) throw answer
        return answer
      },
      wait: async (ms: number) => void waits.push(ms)
    }
  }
}
const ok = { success: true, status: 201 }
const fail = (status?: number) => ({ success: false, status, error: `erro ${status}` })

test("envia com o MP3 anexado, com o conteúdo inteiro", async () => {
  const f = fake(ok)
  assert.deepEqual(await deliverSong({ title: "Canção", audio }, f.deps), { delivered: true, attached: true })
  assert.equal(f.attachments[0][0].name, "Cancao.mp3")
  assert.deepEqual(Buffer.from(f.attachments[0][0].content, "base64"), audio)
  assert.deepEqual(f.waits, [])
})

test("no limite anexa; um byte acima, sem áudio ou vazio vai só o link", async () => {
  for (const [buffer, attached] of [
    [Buffer.alloc(MAX_ATTACHMENT_BYTES), true],
    [Buffer.alloc(MAX_ATTACHMENT_BYTES + 1), false],
    [Buffer.alloc(0), false],
    [null, false]
  ] as const) {
    const f = fake(ok)
    assert.deepEqual(await deliverSong({ title: "x", audio: buffer }, f.deps), { delivered: true, attached })
    assert.deepEqual(f.sent, [attached])
  }
})

test("anexo recusado: reenvia na hora sem ele", async () => {
  for (const status of [400, 413]) {
    const f = fake(fail(status), ok)
    assert.deepEqual(await deliverSong({ title: "x", audio }, f.deps), { delivered: true, attached: false })
    assert.deepEqual(f.sent, [true, false])
    assert.deepEqual(f.waits, [])
  }
})

test("erro passageiro: espera e tenta de novo com o anexo", async () => {
  for (const status of [undefined, 429, 503]) {
    const f = fake(fail(status), ok)
    assert.deepEqual(await deliverSong({ title: "x", audio }, f.deps), { delivered: true, attached: true })
    assert.deepEqual(f.sent, [true, true])
    assert.equal(f.waits.length, 1)
  }
})

test("última tentativa vai sem anexo; se falhar, devolve o erro sem lançar", async () => {
  const f = fake(fail(503))
  assert.deepEqual(await deliverSong({ title: "x", audio }, f.deps), { delivered: false, error: "erro 503" })
  assert.deepEqual(f.sent, [true, true, false])
})

test("recusa definitiva sem anexo não fica tentando", async () => {
  const f = fake(fail(401))
  assert.equal((await deliverSong({ title: "x", audio }, f.deps)).delivered, false)
  assert.deepEqual(f.sent, [true, false])
})

test("exceção no envio não escapa", async () => {
  const f = fake(new Error("input blocked"))
  assert.deepEqual(await deliverSong({ title: "x", audio }, f.deps), { delivered: false, error: "input blocked" })
})

test("nome do arquivo: sem acento, barra ou emoji; nunca vazio nem longo demais", () => {
  assert.equal(songFileName("Pra você, João / Maria 🎵"), "Pra voce Joao Maria.mp3")
  assert.equal(songFileName('../"a"\r\nb'), "a b.mp3")
  for (const empty of ["", "🎵", null, undefined]) assert.equal(songFileName(empty), "Minha musica.mp3")
  assert.ok(songFileName("a".repeat(300)).length <= 84)
})

test("o e-mail só diz que há anexo quando há, e sempre leva os links", () => {
  const base = {
    songTitle: "Canção", style: "Pop", artistName: "DJ",
    listenUrl: "https://site.test/musica/1", downloadUrl: "https://api.test/1/download"
  }
  const withFile = songReadyEmail({ ...base, attached: true })
  const linkOnly = songReadyEmail({ ...base, attached: false })
  assert.match(withFile, /anexado/)
  assert.doesNotMatch(linkOnly, /anexado/)
  for (const html of [withFile, linkOnly]) {
    assert.ok(html.includes(base.listenUrl) && html.includes(base.downloadUrl))
  }
})
