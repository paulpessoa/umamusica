import { test, expect, type Page } from "@playwright/test"

const song = { title: "Domingo no Quintal", artistName: "1Música", lyrics: "[Verso 1]\nO samba começou cedo", style: "samba", tempo: "médio", vibe: "alegre", keyMemories: [], dedicatedTo: "Vó Lina" }
const ready = { status: 200, json: { id: "pedido-1", status: "completed", song_metadata: song, hasAudio: false } }
const notice = (page: Page) => page.getByRole("heading", { name: "Esta música não está disponível" })

// Responde ao pedido na ordem dada; a última resposta se repete.
async function open(page: Page, replies: { status: number; json: object }[]) {
  const calls = { count: 0 }
  await page.route("**/api/**", (route) => {
    if (new URL(route.request().url()).pathname !== "/api/orders/pedido-1") return route.fulfill({ json: {} })
    return route.fulfill(replies[Math.min(calls.count++, replies.length - 1)])
  })
  await page.goto("/musica/pedido-1")
  return calls
}

for (const status of [404, 401]) {
  test(`música que a API recusa (${status}) mostra o aviso e para de tentar`, async ({ page }) => {
    const calls = await open(page, [{ status, json: { error: "x" } }])
    await expect(notice(page)).toBeVisible({ timeout: 10000 })
    await expect(page.getByRole("link", { name: "Ir para o início" })).toHaveAttribute("href", "/")
    await expect(page.getByRole("link", { name: "Entrar na conta" })).toHaveAttribute("href", "/login")
    const before = calls.count
    await page.waitForTimeout(5000)
    expect(calls.count).toBe(before)
  })
}

test("falha passageira da API não vira aviso: a música abre", async ({ page }) => {
  await open(page, [{ status: 503, json: {} }, { status: 404, json: {} }, ready])
  await expect(page.getByRole("heading", { name: song.title })).toBeVisible({ timeout: 14000 })
  await expect(notice(page)).toHaveCount(0)
})

test("música apagada mostra o aviso também para o dono", async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem("umamusica_user", JSON.stringify({ id: "u1", email: "pessoa@exemplo.com", session_token: "x" }))
  )
  await open(page, [{ ...ready, json: { ...ready.json, status: "deleted" } }])
  await expect(notice(page)).toBeVisible()
  await expect(page.getByRole("link", { name: "Minhas músicas" })).toHaveAttribute("href", "/minhas-musicas")
})
