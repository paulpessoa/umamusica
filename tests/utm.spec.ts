import { test, expect } from "@playwright/test"

const visitor = { id: "u-novo", email: "nova@exemplo.com", referral_code: "NOVA1", free_songs_balance: 0, session_token: "token-de-teste" }

test("origem da primeira visita vai no cadastro", async ({ page }) => {
  let verifyBody: any = null
  await page.route("**/api/**", async (route) => {
    if (new URL(route.request().url()).pathname === "/api/verify-otp") {
      verifyBody = route.request().postDataJSON()
      return route.fulfill({ json: { user: visitor } })
    }
    return route.fulfill({ json: { success: true } })
  })

  await page.goto("/faq?utm_source=instagram&utm_campaign=teste-jan")
  // a segunda origem não substitui a primeira
  await page.goto("/login?utm_source=whatsapp&utm_campaign=status")
  await page.locator("input[type=email]").fill(visitor.email)
  await page.getByRole("button", { name: "Receber Código" }).click()
  const digits = page.locator("input[inputmode=numeric]")
  await expect(digits).toHaveCount(6)
  await expect(digits.first()).toBeFocused()
  for (let i = 0; i < 6; i++) await digits.nth(i).fill(String(i + 1))

  await expect.poll(() => verifyBody?.utmSource).toBe("instagram")
  expect(verifyBody.utmCampaign).toBe("teste-jan")
})
