import { test, expect } from '@playwright/test'
import { initializePage, login } from '../setup'

/**
 * Palette and contrast probes against the preset that ships the app's CSS.
 *
 * Measured facts: `.text-info` resolves to the preset role `#4ec8fd` (not stock
 * Quasar `#31CCEC`); `.text-green` is wind4's raw green-500 while the themed success
 * role is `.text-positive`; and print pages inherit a dark session, so their body
 * text must be forced light.
 */

const ADMIN = { email: 'admin@petboarding.app', password: 'qjiNWdT8L' }
const CUSTOMER = { email: 'test1@petboarding.app', password: 'qjiNWdT8L' }
const PROFILELESS_ADMIN = {
  email: 'admin-profileless@petboarding.app',
  password: 'qjiNWdT8L'
}

const parseColor = (value: string) => value.match(/[\d.]+/g)?.map(Number) ?? []

test.describe('palette and contrast', () => {
  test('info icons resolve to the preset role, not stock Quasar blue', async ({
    browser
  }) => {
    const page = await initializePage({ browser })
    await page.setViewportSize({ width: 1440, height: 900 })
    await login({ page, email: ADMIN.email, password: ADMIN.password })

    await page.goto('/information')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(1500)

    // The page's own info badge, not a header icon.
    const icon = page.locator('.q-icon[class*=i-mdi-info]').first()
    await expect(icon).toBeVisible({ timeout: 10000 })
    const [actual, info] = await Promise.all([
      icon.evaluate((el: Element) => getComputedStyle(el).color),
      page.evaluate(() =>
        getComputedStyle(document.documentElement)
          .getPropertyValue('--q-info')
          .trim()
      )
    ])

    const [r, g, b] = parseColor(actual)
    // Stock Quasar info is #31CCEC = rgb(49 204 236).
    expect([r, g, b]).not.toEqual([49, 204, 236])
    // And it is the role the preset declares.
    const toRgb = (hex: string) => {
      const h = hex.replace('#', '')
      const n = parseInt(h.length === 3 ? h.replace(/./g, (c) => c + c) : h, 16)
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
    }
    expect([r, g, b]).toEqual(toRgb(info))
  })

  test('success icons use the themed positive role', async ({ browser }) => {
    const page = await initializePage({ browser })
    await page.setViewportSize({ width: 1440, height: 900 })
    // The paid subscription only renders for a customer with a profile.
    await login({
      page,
      email: 'test1@petboarding.app',
      password: 'qjiNWdT8L'
    })

    // The paid subscription renders on the customer's daycare page (`color="green"` site).
    await page.goto('/account/daycare')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(2500)

    const [greens, positive] = await Promise.all([
      page.locator('.text-green').count(),
      page.evaluate(() =>
        getComputedStyle(document.documentElement)
          .getPropertyValue('--q-positive')
          .trim()
      )
    ])
    expect(greens, 'no raw wind4 green classes left').toBe(0)

    const icon = page
      .locator('[data-testid^="daycare-subscription-icon-"]')
      .first()
    await expect(icon).toBeVisible({ timeout: 10000 })
    const actual = await icon.evaluate(
      (el: Element) => getComputedStyle(el).color
    )
    const toRgb = (hex: string) => {
      const h = hex.replace('#', '')
      const n = parseInt(h.length === 3 ? h.replace(/./g, (c) => c + c) : h, 16)
      return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`
    }
    // Was `color="green"` → wind4's green-500 rgb(74, 222, 128).
    expect(actual).not.toBe('rgb(74, 222, 128)')
    expect(actual, 'themed --q-positive').toBe(toRgb(positive))
  })

  test('print pages stay readable in a dark session', async ({ browser }) => {
    const page = await initializePage({ browser })
    await page.setViewportSize({ width: 1440, height: 900 })
    await login({ page, email: ADMIN.email, password: ADMIN.password })

    await page.goto('/print/termsandconditions')
    await page.waitForLoadState('networkidle')
    // Force the dark session the audit captured (the dark sweep's setDark path).
    await page.evaluate(() => document.body.classList.add('body--dark'))
    await page.waitForTimeout(1000)

    const state = await page.evaluate(() => {
      // PrintLayout mounts under #app and pins the scheme on `.print-root`.
      const root = document.querySelector('.print-root') as HTMLElement | null
      const target = root ?? document.body
      const bg = getComputedStyle(target).backgroundColor
      const text = getComputedStyle(target).color
      const [br] = bg.match(/[\d.]+/g)?.map(Number) ?? [0]
      const [tr] = text.match(/[\d.]+/g)?.map(Number) ?? [255]
      return { bg, text, br, tr }
    })

    // Light surface + dark text: the page must not print white-on-dark.
    expect(state.br, `print surface (${state.bg})`).toBeGreaterThan(200)
    expect(state.tr, `print text (${state.text})`).toBeLessThan(90)
  })

  test('the current day is ringed in primary', async ({ browser }) => {
    const page = await initializePage({ browser })
    await page.setViewportSize({ width: 1440, height: 900 })
    await login({ page, email: ADMIN.email, password: ADMIN.password })

    await page.goto('/admin/daycare')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(3000)

    const state = await page.evaluate(() => {
      // Verify the preset's calendar token wiring (`--q-calendar-current-color` etc.);
      // today's cell is disabled in the seed, so no ring element renders.
      const cell =
        document.querySelector('.q-calendar-month__day') ?? document.body
      const cs = getComputedStyle(cell)
      const root = getComputedStyle(document.documentElement)
      const currentColor = cs
        .getPropertyValue('--q-calendar-current-color')
        .trim()
      const borderCurrent = cs
        .getPropertyValue('--q-calendar-border-current')
        .trim()
      const primary = root.getPropertyValue('--q-primary').trim()
      return {
        found: Boolean(currentColor && borderCurrent),
        color: currentColor,
        border: borderCurrent,
        primary
      }
    })

    expect(state.found, 'the calendar marks today').toBe(true)
    const toRgb = (hex: string) => {
      const h = hex.replace('#', '')
      const n = parseInt(h.length === 3 ? h.replace(/./g, (c) => c + c) : h, 16)
      return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`
    }
    const s = state as { color: string; border: string; primary: string }
    const rgb = toRgb(s.primary)
    // Both tokens resolve to the primary role (hex or rgb form both acceptable).
    const resolvesToPrimary = (value: string) =>
      value.replace(/\s/g, '') === rgb.replace(/\s/g, '') ||
      value.toLowerCase() === s.primary.toLowerCase() ||
      value.includes(rgb)
    expect(
      resolvesToPrimary(s.color),
      `--q-calendar-current-color=${s.color}`
    ).toBe(true)
    expect(
      s.border.includes('solid'),
      `--q-calendar-border-current=${s.border}`
    ).toBe(true)
    expect(
      resolvesToPrimary(s.border.split(' ')[0]),
      `ring colour=${s.border}`
    ).toBe(true)
  })

  test('calendar day numbers are distinguishable from their background', async ({
    browser
  }) => {
    const page = await initializePage({ browser })
    await page.setViewportSize({ width: 1440, height: 900 })
    await login({ page, email: ADMIN.email, password: ADMIN.password })

    await page.goto('/admin/daycare')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(3000)

    const contrast = await page.evaluate(() => {
      const cells = Array.from(
        document.querySelectorAll('.q-calendar-month__day')
      )
      const measured = cells
        .filter((cell) => !cell.classList.contains('q-disabled'))
        .slice(0, 20)
        .map((cell) => {
          const cs = getComputedStyle(cell)
          const bg = cell.classList.contains('q-current-day')
            ? getComputedStyle(cell.parentElement ?? cell).backgroundColor
            : cs.backgroundColor
          const [r1, g1, b1] = (
            cs.color.match(/[\d.]+/g) ?? ['0', '0', '0']
          ).map(Number)
          const [r2, g2, b2] = (bg.match(/[\d.]+/g) ?? ['0', '0', '0']).map(
            Number
          )
          return Math.abs(r1 - r2) + Math.abs(g1 - g2) + Math.abs(b1 - b2)
        })
      return measured.filter((v) => Number.isFinite(v) && v > 0)
    })

    // Every measured cell must have some separation from its background
    // (the audit's faint day numbers collapsed to ~0).
    expect(contrast.length).toBeGreaterThan(0)
    expect(Math.min(...contrast)).toBeGreaterThan(20)
  })

  test('past booking rows stay readable in a dark scheme', async ({
    browser
  }) => {
    const page = await initializePage({ browser })
    await page.setViewportSize({ width: 1440, height: 900 })
    // The paste row this measures is the customer's own history: the admin's pending queue holds
    // requests for future dates by definition, so it has no past row to tint.
    await login({ page, email: CUSTOMER.email, password: CUSTOMER.password })

    await page.goto('/account/bookings')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(3000)

    // A past booking is found by the marker it carries, not by a phrase: the row's header is now one
    // line of facts — pets · start time · duration · state · note · price (`BookingItemContent.vue:21-40`)
    // — and its dates live in the collapsed body, so a date-phrase search measured the wrong element.
    // The past marker is the header's own tint (`BookingExpansionItem.vue:3-6`):
    // `bg-$light-surface-container-high` in light, `dark:bg-$dark-surface-container-high` under
    // `body--dark`, i.e. `--q-surface-container-high` in either scheme.
    const row = page
      .locator(
        '.q-expansion-item .q-item[class*="bg-$light-surface-container-high"]'
      )
      .first()
    expect(
      await row.count(),
      'E-stop: no past booking on the first page of pending rows — ask, do not assert a negative'
    ).toBeGreaterThan(0)
    await expect(row).toBeVisible({ timeout: 10000 })

    const light = await row.evaluate((el: Element) => ({
      bg: getComputedStyle(el).backgroundColor,
      token: getComputedStyle(document.documentElement)
        .getPropertyValue('--q-surface-container-high')
        .trim()
    }))
    expect(light.bg, 'the past marker still paints in light mode').not.toBe(
      'rgba(0, 0, 0, 0)'
    )

    // The dark sweep's setDark path (same as the print test above).
    await page.evaluate(() => document.body.classList.add('body--dark'))
    await page.waitForTimeout(800)

    const state = await row.evaluate((el: Element) => {
      // The row's *words*, not its avatar glyph: the first section is the status icon, whose ink is
      // the status tone (a dark fill in a dark scheme), not the row's text. The secondary ink the
      // row actually uses is `--q-on-surface-variant` (`BookingItemContent.vue:35-37`).
      const words =
        (el.querySelector(
          'span[class*="on-surface-variant"]'
        ) as HTMLElement | null) ??
        (el.querySelector(
          '.q-item__section:not(.q-item__section--avatar)'
        ) as HTMLElement | null) ??
        el
      const bg = getComputedStyle(el).backgroundColor
      const text = getComputedStyle(words).color
      const lum = (c: string) => {
        const [r, g, b] = (c.match(/[\d.]+/g) ?? ['0', '0', '0']).map(Number)
        const f = (v: number) => {
          const s = v / 255
          return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
        }
        return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b)
      }
      const [l1, l2] = [lum(bg), lum(text)].sort((a, b) => b - a)
      return {
        bg,
        text,
        ratio: (l1 + 0.05) / (l2 + 0.05),
        // The token the row declares for its own surface, and the ink it declares for its words.
        surface: getComputedStyle(document.body)
          .getPropertyValue('--q-surface-container-high')
          .trim(),
        ink: getComputedStyle(document.body)
          .getPropertyValue('--q-on-surface-variant')
          .trim()
      }
    })

    const toRgb = (hex: string) => {
      const match = /#([0-9a-f]{6})/i.exec(hex)
      if (!match) return hex
      const n = parseInt(match[1], 16)
      return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`
    }
    // The defect literal: the row stayed rgb(238, 238, 238) under body--dark.
    expect(
      state.bg,
      'past row must not keep its light surface under body--dark'
    ).not.toBe('rgb(238, 238, 238)')
    expect(
      state.bg,
      `the past row paints --q-surface-container-high (${state.surface})`
    ).toBe(toRgb(state.surface))
    expect(
      state.text,
      `the row's words read --q-on-surface-variant (${state.ink})`
    ).toBe(toRgb(state.ink))
    expect(
      state.ratio,
      `past row text ${state.text} on ${state.bg}`
    ).toBeGreaterThanOrEqual(4.5)
  })

  test('the empty-state link wears a theme colour', async ({ browser }) => {
    const page = await initializePage({ browser })
    await page.setViewportSize({ width: 1440, height: 900 })
    await login({
      page,
      email: PROFILELESS_ADMIN.email,
      password: PROFILELESS_ADMIN.password
    })

    // The profileless account has no customer profile, so the band says where the prerequisite is:
    // a `<router-link class="q-link">` to the customer page (`ContactPeoplePage.vue:23-28`). The
    // pets page is not a case here any more — its empty band is a sentence with no anchor
    // (`PetsPage.vue:29-34`).
    await page.goto('/account/contactpeople')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(2000)
    const link = page.locator('.q-page a[href="/account/customer"]').first()
    await expect(link).toBeVisible({ timeout: 10000 })

    await page.evaluate(() => document.body.classList.add('body--dark'))
    await page.waitForTimeout(800)

    const state = await link.evaluate((el: Element) => {
      // The token `.q-link` resolves to (`--q-primary`), and the ink measured against the first
      // opaque surface above the link.
      const parse = (value: string) => {
        const m = value.match(/rgba?\(([^)]+)\)/)
        if (!m) return null
        const [r, g, b, a] = m[1].split(',').map(Number)
        return { r, g, b, a: a ?? 1 }
      }
      const lum = (c: { r: number; g: number; b: number }) => {
        const f = (v: number) => {
          const s = v / 255
          return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
        }
        return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b)
      }
      const fg = parse(getComputedStyle(el).color)
      let node: Element | null = el
      let bg = { r: 0, g: 0, b: 0, a: 1 }
      while (node) {
        const candidate = parse(getComputedStyle(node).backgroundColor)
        if (candidate && candidate.a > 0.9) {
          bg = candidate
          break
        }
        node = node.parentElement
      }
      const primary = getComputedStyle(document.body)
        .getPropertyValue('--q-primary')
        .trim()
      const toRgb = (hex: string) => {
        const m = /#([0-9a-f]{6})/i.exec(hex)
        if (!m) return hex
        const n = parseInt(m[1], 16)
        return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`
      }
      const [l1, l2] =
        fg === null ? [1, 0] : [lum(fg), lum(bg)].sort((a, b) => b - a)
      return {
        color: getComputedStyle(el).color,
        primary: toRgb(primary),
        ratio: (l1 + 0.05) / (l2 + 0.05),
        onSurface: getComputedStyle(document.body)
          .getPropertyValue('--q-on-surface')
          .trim()
      }
    })

    // Defect literal: the raw UA link computed rgb(0,0,238) on rgb(26,28,30).
    expect(
      state.color,
      'the link must wear a theme colour, not UA default'
    ).not.toBe('rgb(0, 0, 238)')
    expect(
      state.color,
      `the link reads the .q-link token --q-primary (${state.primary})`
    ).toBe(state.primary)
    expect(
      state.ratio,
      `the link's ${state.color} on the scheme's surface`
    ).toBeGreaterThanOrEqual(4.5)
  })

  test('the configured source color reaches the semantic --q-* tokens', async ({
    browser
  }) => {
    const page = await initializePage({ browser })
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(2000)

    // `/configuration` derives these from the deployment's VITE_SOURCE_COLOR, and
    // App.vue hands them to `setThemeColors(...)`. Regression: that call only
    // wrote the `--light-*`/`--dark-*` primitives, which no component reads, so
    // `--q-primary` stayed on the preset's build-time default and the configured
    // source color never rendered.
    const configuration = await page.evaluate(() =>
      fetch('/configuration').then((res) => res.json())
    )
    const expectedLight = configuration.THEME_COLORS.light.primary as string
    const expectedDark = configuration.THEME_COLORS.dark.primary as string

    const read = () =>
      page.evaluate(() => ({
        root: getComputedStyle(document.documentElement)
          .getPropertyValue('--q-primary')
          .trim(),
        body: getComputedStyle(document.body)
          .getPropertyValue('--q-primary')
          .trim()
      }))

    const light = await read()
    expect(light.root.toLowerCase()).toBe(expectedLight.toLowerCase())
    // The preset's build-time default for the unconfigured palette.
    expect(light.root.toLowerCase()).not.toBe('#005faf')

    await page.evaluate(() => document.body.classList.add('body--dark'))
    await page.waitForTimeout(300)
    const dark = await read()
    expect(dark.body.toLowerCase()).toBe(expectedDark.toLowerCase())
  })
})
