import { test, expect } from "@playwright/test"

const song = { title: "Domingo no Quintal", artistName: "1Música", lyrics: "[Verso 1]\nO samba começou cedo", style: "samba", tempo: "médio", vibe: "alegre", keyMemories: [], dedicatedTo: "Vó Lina" }
const visitor = { id: "u-novo", email: "nova@exemplo.com", referral_code: "NOVA1", free_songs_balance: 0, session_token: "token-de-teste" }

// Quem recebe a música pelo WhatsApp chega em /musica/:id?ref=CODIGO e cria a conta a partir dali.
for (const [name, query, saved, expected] of [
  ["código do link vale no cadastro", "?ref=AMIGO1", null, "AMIGO1"],
  ["link sem código mantém o convite já guardado", "", "ANTIGO1", "ANTIGO1"],
] as const) {
  test(`indicação pela página da música: ${name}`, async ({ page }) => {
    let verifyBody: any = null
    await page.route("**/api/**", async (route) => {
      const path = new URL(route.request().url()).pathname
      if (path === "/api/orders/pedido-1") {
        return route.fulfill({ json: { id: "pedido-1", status: "completed", song_metadata: song, hasAudio: false } })
      }
      if (path === "/api/verify-otp") {
        verifyBody = route.request().postDataJSON()
        return route.fulfill({ json: { user: visitor } })
      }
      return route.fulfill({ json: { success: true } })
    })
    if (saved) await page.addInitScript((code) => localStorage.setItem("umamusica_ref", code), saved)

    await page.goto(`/musica/pedido-1${query}`)
    await page.getByRole("link", { name: /Criar música por/ }).click()
    await page.locator("input[type=email]").fill(visitor.email)
    await page.getByRole("button", { name: "Receber Código" }).click()
    const digits = page.locator("input[inputmode=numeric]")
    await expect(digits).toHaveCount(6)
    await expect(digits.first()).toBeFocused()
    for (let i = 0; i < 6; i++) await digits.nth(i).fill(String(i + 1))

    await expect.poll(() => verifyBody?.referralCode).toBe(expected)
  })
}
