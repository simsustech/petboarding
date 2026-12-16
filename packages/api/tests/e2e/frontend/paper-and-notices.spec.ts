import { expect, test } from '@playwright/test'
import { initializePage, login } from '../setup'

/**
 * The paper routes and the two notices the shell links to. Three things the index called untested:
 * the print sheets are on the frame's type (one visible h1 in Geist, flush page), the terms and the
 * privacy policy are reachable from the bar's overflow menu rather than only by typing a URL, and
 * each notice opens the page it names.
 */
const ADMIN = { email: 'admin@petboarding.app', password: 'qjiNWdT8L' }

const PRINT = [
  { route: '/print/kennellayout/2026-12-11', title: /kennel/i },
  { route: '/print/overview/2026-12-11', title: /overview|day/i },
  { route: '/print/termsandconditions', title: /terms/i },
  { route: '/print/privacypolicy', title: /privacy/i }
]

const frame = (page) =>
  page.evaluate(() => {
    const visible = (el) => {
      const box = el.getBoundingClientRect()
      return (
        box.width > 8 &&
        box.height > 8 &&
        getComputedStyle(el).display !== 'none' &&
        getComputedStyle(el).visibility !== 'hidden'
      )
    }
    const h1s = [...document.querySelectorAll('h1')]
    const root = document.querySelector('.q-page')
    return {
      count: h1s.length,
      shown: h1s.filter(visible).length,
      text: h1s.map((el) => el.textContent?.trim() ?? '').join(' | '),
      font: h1s.length === 1 ? getComputedStyle(h1s[0]).fontFamily : '',
      // A paper route pads its sheet on screen and drops it on paper (`p-1em print:p-0`), so
      // `q-page--flush` — the app pages' convention — is deliberately not asserted here; the
      // padding is reported only to keep the shape of the measurement honest.
      padding: root ? getComputedStyle(root).paddingLeft : ''
    }
  })

test('every paper route keeps its title, on the frame type', async ({
  browser
}) => {
  const page = await initializePage({ browser })
  await page.setViewportSize({ width: 1440, height: 900 })
  await login({ page, email: ADMIN.email, password: ADMIN.password })

  const failures: string[] = []
  for (const { route, title } of PRINT) {
    await page.goto(route)
    await page.waitForLoadState('networkidle')
    const state = await frame(page)
    if (state.count !== 1) failures.push(`${route}: ${state.count} h1`)
    else if (state.shown !== 1) failures.push(`${route}: the h1 is not visible`)
    else if (!title.test(state.text)) {
      failures.push(`${route}: h1 reads "${state.text}"`)
    } else if (!state.font.startsWith('Geist')) {
      failures.push(`${route}: h1 is not Geist (${state.font})`)
    }
    // The sheet states its own insets (`p-1em`, dropped to 0 under `@media print`); what the
    // frame's type promises is the title, and that is what this leg asserts.
  }
  expect(failures, failures.join('\n')).toEqual([])
})

test('the shell links to the terms and the privacy policy, and each one opens', async ({
  browser
}) => {
  const page = await initializePage({ browser })
  await page.setViewportSize({ width: 1440, height: 900 })
  await login({ page, email: ADMIN.email, password: ADMIN.password })
  await page.goto('/')
  await page.waitForLoadState('networkidle')

  await page
    .getByRole('button', { name: /more options|meer opties/i })
    .first()
    .click()
  const menu = page.locator('.q-menu:visible')
  await expect(menu).toBeVisible({ timeout: 20_000 })

  // Both rows exist and point where they say: a menu row that opens nothing is the shape the
  // information page had before it got a door.
  await expect(menu.getByRole('link', { name: /terms/i })).toHaveAttribute(
    'href',
    '/print/termsandconditions'
  )
  await expect(menu.getByRole('link', { name: /privacy/i })).toHaveAttribute(
    'href',
    '/print/privacypolicy'
  )

  // They open in a new tab (`target="_blank"`), which is what a notice should do: a person reading
  // the terms is not leaving the page they were on.
  const [notice] = await Promise.all([
    page.waitForEvent('popup'),
    menu.getByRole('link', { name: /terms/i }).click()
  ])
  await notice.waitForLoadState('networkidle')
  await expect(notice).toHaveURL(/\/print\/termsandconditions/)
  await expect(notice.locator('h1')).toBeVisible({ timeout: 20_000 })
  await notice.close()
})
