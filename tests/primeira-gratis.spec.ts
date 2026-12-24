import { test, expect, type Page } from "@playwright/test"

const user = { id: "u", email: "a@exemplo.com", free_songs_balance: 0, session_token: "t" }

async function mockApi(page: Page, status: string, onApply: (body: any) => void = () => {}) {
  await page.route("**/api/**", async (route) => {
    const path = new URL(route.request().url()).pathname
    if (path === "/api/coupons") return route.fulfill({ json: { coupons: [{ code: "PRIMEIRAMUSICA", status }] } })
    if (path === "/api/orders/p1") return route.fulfill({ json: { id: "p1", status: "pending_payment" } })
    if (path.endsWith("/apply-coupon")) {
      onApply(route.request().postDataJSON())
      return route.fulfill({ status: 400, json: { error: "recusado" } })
    }
    return route.fulfill({ json: { success: true } })
  })
}

test("primeira grátis no pagamento aplica o cupom", async ({ page }) => {
  let body: any = null
  await mockApi(page, "ativo", (b) => (body = b))
  await page.addInitScript((u) => localStorage.setItem("umamusica_user", JSON.stringify(u)), user)
  await page.goto("/checkout/p1")
  await page.getByRole("button", { name: "Usar minha primeira grátis" }).click()
  await expect.poll(() => body?.coupon).toBe("PRIMEIRAMUSICA")
})

test("cupom esgotado não é prometido", async ({ page }) => {
  await mockApi(page, "esgotado")
  const coupons = page.waitForResponse("**/api/coupons")
  await page.goto("/")
  await coupons
  await expect(page.getByRole("link", { name: /Criar música por/ }).first()).toBeAttached()
  await expect(page.getByText("PRIMEIRAMUSICA")).toHaveCount(0)
})
