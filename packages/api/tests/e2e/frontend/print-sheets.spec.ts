import { test, expect } from '@playwright/test'
import { initializePage, login } from '../setup'

/**
 * A printed sheet is not exempt from the grammar: it carries a visible title on screen, its date in
 * words, and a screen-only way back — and it prints on paper, never on a dark screen.
 */

const ADMIN = { email: 'admin@petboarding.app', password: 'qjiNWdT8L' }

const PRINT = [
  '/print/kennellayout/2026-12-11',
  '/print/overview/2026-12-11',
  '/print/petlabels',
  '/print/bookinglabels'
]

test('print routes carry a visible heading and light tokens', async ({
  browser
}) => {
  const page = await initializePage({ browser })
  // The sheets read the signed-in employee's data, so an anonymous visit is a 401 and a blank page.
  await login({ page, email: ADMIN.email, password: ADMIN.password })
  await page.setViewportSize({ width: 1440, height: 900 })
  for (const route of PRINT) {
    await page.goto(route)
    await page.waitForLoadState('networkidle')
    const state = await page.evaluate(() => {
      const h1s = [...document.querySelectorAll('h1')]
      return {
        h1: h1s.length,
        visible: h1s.filter((el) => el.getBoundingClientRect().height > 8)
          .length,
        // The dark variant is a body class, not a computed colour: `PrintLayout` pins light tokens
        // precisely so a dark session does not print a dark sheet, and an unstyled body is
        // transparent rather than white.
        dark: document.body.classList.contains('body--dark'),
        back: Boolean(
          document.querySelector(
            '[data-print-back], a[href*="/employee/"], a[href*="/account/"]'
          )
        )
      }
    })
    expect(state.h1, `${route} renders one h1`).toBe(1)
    expect(state.visible, `${route} h1 is visible on the screen`).toBe(1)
    expect(state.dark, `${route} prints on paper, not on a dark screen`).toBe(
      false
    )
    expect(state.back, `${route} offers a screen-only way back`).toBe(true)
  }
})
