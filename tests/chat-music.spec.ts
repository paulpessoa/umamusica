import { test, expect } from "@playwright/test"

const ORDER_ID = "test_order_123"
const user = {
  id: "u1",
  email: "paul@example.com",
  name: "Paul",
  free_songs_balance: 0,
  session_token: "token-de-teste"
}
const song = {
  title: "Samba do Carlos",
  lyrics: "[Verso 1]\nCarlos faz sessenta com a família no quintal",
  style: "Samba",
  tempo: "Alegre",
  vibe: "Festa",
  arrangement: "cavaquinho e pandeiro",
  artistName: "Compositor IA",
  keyMemories: ["churrasco", "pescar"],
  dedicatedTo: "Carlos"
}

test("deve completar o fluxo: chat, checkout com Pix, revisão da letra e música pronta", async ({ page }) => {
  // Estado do pedido no "servidor". Nenhuma chamada sai para a API real.
  let status = "pending_payment"
  let checkoutBody: any = null
  let checkoutCalls = 0
  let generateBody: any = null
  let chatTurns = 0

  const order = () => ({
    id: ORDER_ID,
    email: user.email,
    status,
    payment_id: "123456",
    song_metadata: ["lyrics_review", "processing", "completed"].includes(status) ? song : null,
    hasAudio: status === "completed"
  })

  await page.route("**/api/**", async (route) => {
    const path = new URL(route.request().url()).pathname
    const body = () => route.request().postDataJSON()

    if (path === "/api/health") return route.fulfill({ json: { status: "ok" } })
    if (path === "/api/users/me") return route.fulfill({ json: { user, orders: [], referredUsers: [] } })
    if (path === "/api/chat") {
      chatTurns++
      return route.fulfill({ json: { text: `Resposta ${chatTurns}: me conta mais?`, sessionId: "sessao-1" } })
    }
    if (path === "/api/checkout") {
      checkoutBody = body()
      checkoutCalls++
      await new Promise((r) => setTimeout(r, 500))
      return route.fulfill({ json: { orderId: ORDER_ID, status } })
    }
    if (path === `/api/orders/${ORDER_ID}/generate-pix`) {
      return route.fulfill({
        json: { paymentId: "123456", paymentQr: "data:image/png;base64,AAAA", paymentCopiaCola: "pix-de-teste" }
      })
    }
    if (path === `/api/orders/${ORDER_ID}/compose-lyrics`) {
      status = "lyrics_review"
      return route.fulfill({ json: { status, song_metadata: song } })
    }
    if (path === `/api/orders/${ORDER_ID}/generate`) {
      generateBody = body()
      status = "completed"
      return route.fulfill({ status: 202, json: { status: "processing" } })
    }
    if (path === `/api/orders/${ORDER_ID}`) return route.fulfill({ json: order() })
    return route.fulfill({ status: 404, json: { error: "não simulado" } })
  })

  // 1. Página inicial
  await page.goto("/")
  await expect(page).toHaveTitle(/1Música/i)

  // 2. Chat, já logado (o login tem teste próprio em login.spec.ts)
  await page.evaluate((u) => localStorage.setItem("umamusica_user", JSON.stringify(u)), user)
  await page.goto("/chat")
  await expect(page.getByText("Vou te ajudar a transformar essa história")).toBeVisible()

  const chatInput = page.getByPlaceholder("Digite sua mensagem...")
  const composeButton = page.getByRole("button", { name: "Concluir e Compor Música" })
  await expect(composeButton).toBeHidden()

  const messages = [
    "É para o aniversário de 60 anos do meu pai Carlos.",
    "Ele ama churrasco, pescar e a família reunida.",
    "Quero um samba bem alegre."
  ]
  for (const [i, text] of messages.entries()) {
    await chatInput.fill(text)
    await chatInput.press("Enter")
    await expect(page.getByText(`Resposta ${i + 1}:`)).toBeVisible()
  }

  // 3. Checkout: a conversa precisa ir junto, senão a letra sai do nada
  await composeButton.dblclick() // toque duplo não pode criar dois pedidos
  await expect(page).toHaveURL(new RegExp(`/checkout/${ORDER_ID}`))
  expect(checkoutCalls).toBe(1)
  expect(checkoutBody.sessionId).toBe("sessao-1")
  expect(
    checkoutBody.messages.filter((m: any) => m.sender === "user").map((m: any) => m.text)
  ).toEqual(messages)

  // 4. Pix gerado e depois pago
  await page.getByRole("button", { name: /Pagar R\$.*via Pix/ }).click()
  await expect(page.getByRole("button", { name: "Copiar Pix" })).toBeVisible()
  status = "paid"

  // 5. Revisão da letra
  await expect(page.getByRole("heading", { name: "Revise sua letra" })).toBeVisible({ timeout: 15000 })
  const lyrics = page.locator("textarea")
  await expect(lyrics).toHaveValue(song.lyrics)
  await lyrics.fill(`${song.lyrics}\nE o samba não tem hora pra acabar`)
  await page.getByRole("button", { name: "Gerar minha música" }).click()

  // 6. Música pronta, gerada com a letra editada
  await expect(page.getByRole("button", { name: /Compor mais uma música/ })).toBeVisible({ timeout: 15000 })
  await expect(page.getByText(song.title).first()).toBeVisible()
  expect(generateBody.lyrics).toContain("E o samba não tem hora pra acabar")
})
