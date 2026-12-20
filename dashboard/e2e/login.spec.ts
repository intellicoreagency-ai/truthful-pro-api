import { expect, test } from '@playwright/test'

// Signed-out visitor: the sign-in screen renders, makes no unexpected requests, and logs no console errors.
test('sign-in screen renders for a signed-out visitor', async ({ page }) => {
  const errors: string[] = []
  const external: string[] = []
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  page.on('request', (r) => { const u = new URL(r.url()); if (u.hostname !== '127.0.0.1') external.push(r.url()) })
  await page.route('**/staff/v1/**', (route) => {
    const url = route.request().url()
    if (url.includes('/auth/methods')) return route.fulfill({ json: { passkey: true, whatsappMessage: false, whatsappCode: false } })
    return route.fulfill({ status: 401, json: { error: 'unauthorized' } })
  })
  await page.goto('/')
  await expect(page.locator('.login .card h1')).toBeVisible()
  await expect(page.locator('.login .card button').first()).toBeVisible()
  expect(external, 'no request leaves the local dev server').toEqual([])
  // 401 from the stubbed API is expected noise; anything else is a real error.
  expect(errors.filter((e) => !e.includes('401'))).toEqual([])
})
