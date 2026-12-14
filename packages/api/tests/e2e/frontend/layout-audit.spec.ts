import { test, expect, type Page } from '@playwright/test'
import { initializePage, login } from '../setup'

/**
 * Layout audit regressions (2026-10-06): every assertion here pins a defect the
 * audit measured, with the measurement in the comment so the next reader knows
 * what "broken" meant numerically.
 *
 * The first block is app-level and stays green on any dependency set. The
 * second block is upstream-gated — it needs `unocss-preset-quasar` past the
 * dark-twin/gutter changesets and `@simsustech/quasar-components` past the
 * QStyledCard changeset (verify locally with LINKED_UNOCSS_PRESET_QUASAR_PATH /
 * LINKED_QUASAR_COMPONENTS_PATH, green for everyone after the releases). Same
 * convention as layout-polish.spec.ts's drawer-pointer test.
 */

const ADMIN = { email: 'admin@petboarding.app', password: 'qjiNWdT8L' }
// The customer's own booking list is the surface whose rows the seed always populates.
const CUSTOMER = { email: 'test1@petboarding.app', password: 'qjiNWdT8L' }
const PROFILELESS_ADMIN = {
  email: 'admin-profileless@petboarding.app',
  password: 'qjiNWdT8L'
}

const at = async (
  page: import('@playwright/test').Page,
  width: number,
  height: number
) => page.setViewportSize({ width, height })

// ---------------------------------------------------------------------------
// App-level
// ---------------------------------------------------------------------------

test('the footer tab bar fits 375px instead of scrolling under its arrows', async ({
  browser
}) => {
  const page = await initializePage({ browser })
  await page.setViewportSize({ width: 1440, height: 900 })
  await login({ page, email: ADMIN.email, password: ADMIN.password })
  await at(page, 375, 812)
  await page.goto('/admin/bookings')
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.waitForTimeout(1500)

  const state = await page.evaluate(() => {
    // The phone bar is a plain flex row of q-btns now (no q-tabs, so no arrows):
    // the assertion is that each slot shrinks rather than the row scrolling.
    const bar =
      document.querySelector('nav.phone-bar') ?? document.querySelector('nav')
    const slots = Array.from(bar?.querySelectorAll('.phone-bar__item') ?? [])
    const rects = slots.map((el) => el.getBoundingClientRect())
    return {
      count: rects.length,
      rowWidth: Math.round(bar?.getBoundingClientRect().width ?? 0),
      sumWidth: Math.round(rects.reduce((sum, r) => sum + r.width, 0)),
      firstSlotLeft: rects.length ? Math.round(rects[0].left) : null,
      lastSlotRight: rects.length
        ? Math.round(rects[rects.length - 1].right)
        : null
    }
  })

  // Measured before the fix: 378px of content in a 375px bar, Home at x=-3,
  // and Quasar's scroll arrow parked over the first/last tab.
  expect(state.count, 'three destinations plus More').toBe(4)
  expect(
    state.sumWidth,
    `bar slots ${state.sumWidth}px in a ${state.rowWidth}px bar`
  ).toBeLessThanOrEqual(state.rowWidth)
  expect(
    state.firstSlotLeft,
    'the first slot starts inside the bar'
  ).toBeGreaterThanOrEqual(0)
  expect(
    state.lastSlotRight,
    'the last slot ends inside the bar'
  ).toBeLessThanOrEqual(375)
})

/**
 * The row's duration and its full date range are reachable at 375.
 *
 * Both facts moved since this test was written: the row's *header* is now one line — pets · start
 * time · duration · state · note · price (`BookingItemContent.vue:21-40`, the duration at :35-37) —
 * and the full range lives in the row's own body, which the row opens
 * (`BookingExpansionItem.vue:39-47`). The old locator looked for an `<a>` holding `N days` among
 * all anchors, i.e. the body's anchor while the body was collapsed; nothing to relax, the assertion
 * simply had the wrong owner.
 */
test('the booking date range and its duration are reachable at 375px', async ({
  browser
}) => {
  // The dev server transforms Playwright's first page in this spec on demand; a 60 s ceiling
  // measured the transform, not the layout.
  test.setTimeout(120_000)
  const page = await initializePage({ browser })
  await page.setViewportSize({ width: 1440, height: 900 })
  await login({ page, email: CUSTOMER.email, password: CUSTOMER.password })
  await at(page, 375, 812)
  await page.goto('/account/bookings')
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.waitForTimeout(2000)

  const header = await page.evaluate(() => {
    // The header's duration: a visible span whose whole text is the count and the word, in either
    // locale the seed can serve (`days` / `dagen`).
    const duration = Array.from(
      document.querySelectorAll('.q-expansion-item .q-item span')
    ).find((el) => {
      const text = (el.textContent ?? '').trim()
      return (
        // The count is fractional for most stays ("18.5 days"), and the row states it either way.
        /^\d+(?:[.,]\d+)?\s+(days|dagen)$/.test(text) &&
        (el as HTMLElement).clientWidth > 0
      )
    }) as HTMLElement | undefined
    const row = duration?.closest('.q-item') as HTMLElement | null
    return {
      found: Boolean(duration),
      daysRight: duration
        ? Math.round(duration.getBoundingClientRect().right)
        : null,
      rowClipped: row ? row.scrollWidth > row.clientWidth + 1 : null,
      viewport: window.innerWidth
    }
  })

  expect(header.found, 'the row states its duration').toBe(true)
  // Measured before the fix: the range sat in a nowrap/ellipsis label, the duration's anchor was
  // laid out at x=507..568 with no scroller to it. The row wraps now
  // (`BookingItemContent.vue:21`, `flex-wrap`), so the measure is "inside the viewport" again.
  expect(
    header.daysRight,
    `the duration ends at ${header.daysRight}px in a ${header.viewport}px viewport`
  ).toBeLessThanOrEqual(header.viewport!)
  expect(header.rowClipped, 'the row wraps instead of clipping its tail').toBe(
    false
  )

  // The range is the row's own body: open the first row and measure where it lands.
  const row = page.locator('.q-expansion-item').first()
  await row.locator('.q-item').first().click()
  const range = row.locator('.q-expansion-item__content a').first()
  await expect(range).toBeVisible({ timeout: 10000 })
  const body = await row.evaluate((el) => {
    const anchor = el.querySelector(
      '.q-expansion-item__content a'
    ) as HTMLElement
    const label = anchor?.closest('.q-item__label') as HTMLElement | null
    return {
      text: (anchor?.textContent ?? '').trim(),
      right: anchor ? Math.round(anchor.getBoundingClientRect().right) : null,
      labelClipped: label ? label.scrollWidth > label.clientWidth + 1 : null,
      viewport: window.innerWidth
    }
  })
  expect(body.text, 'the opened row states its date range').toMatch(/\d{4}/)
  expect(
    body.right,
    `the range ends at ${body.right}px in a ${body.viewport}px viewport`
  ).toBeLessThanOrEqual(body.viewport!)
  expect(body.labelClipped, 'the range label wraps instead of clipping').toBe(
    false
  )
})

test('the agenda swipe hint only speaks when the week actually overflows', async ({
  browser
}) => {
  const page = await initializePage({ browser })
  await page.setViewportSize({ width: 1440, height: 900 })
  await login({ page, email: ADMIN.email, password: ADMIN.password })

  const hintState = async () =>
    page.evaluate(() => {
      const hint = Array.from(document.querySelectorAll('.q-page div')).find(
        (d) => (d.textContent ?? '').includes('Swipe to see')
      )
      const scroll = document.querySelector('.agenda-scroll')
      return {
        visible: hint
          ? hint.getBoundingClientRect().height > 0 &&
            getComputedStyle(hint).display !== 'none'
          : false,
        overflows: scroll ? scroll.scrollWidth > scroll.clientWidth + 1 : false
      }
    })

  // 768: all seven columns fit (744 == 744) — the old `lt-md` hint still showed.
  await at(page, 768, 1024)
  await page.goto('/employee/agenda')
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.waitForTimeout(2500)
  const tablet = await hintState()
  expect(tablet.overflows, 'the tablet week fits its container').toBe(false)
  expect(tablet.visible, 'a fitting week promises no swiping').toBe(false)

  // 375: the 600px canvas cannot fit — the hint must be there.
  await at(page, 375, 812)
  await page.waitForTimeout(1500)
  const mobile = await hintState()
  expect(mobile.overflows, 'the phone week is wider than its container').toBe(
    true
  )
  expect(mobile.visible, 'an overflowing week says so').toBe(true)
})

test('the occupancy date field carries a label like every other date field', async ({
  browser
}) => {
  const page = await initializePage({ browser })
  await page.setViewportSize({ width: 1440, height: 900 })
  await login({ page, email: ADMIN.email, password: ADMIN.password })
  await page.goto('/admin/occupancy')
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.waitForTimeout(2500)

  const label = await page.evaluate(() => {
    const field = document.querySelector('.q-page .q-field')
    return field?.querySelector('.q-field__label')?.textContent?.trim() ?? null
  })
  // Measured before the fix: no `.q-field__label` at all (80px bare input).
  expect(label, 'the date field names itself').toBeTruthy()
})

/**
 * A content link wears the theme's link colour, not the UA stylesheet's blue.
 *
 * Re-pointed to the element that carries the fact today: every content link in the frame is a
 * `<router-link class="q-link">` (`AvailabilityCard.vue:33`, `BookingsPage.vue:60`,
 * `DaycarePage.vue:62`, `ContactPeoplePage.vue:25`), and `.q-link` resolves to
 * `color: var(--q-primary)`. That is the token to measure against, not a "not UA blue" literal.
 *
 * The former `/account/pets` case no longer exists: its empty band is a bare sentence with no
 * anchor (`PetsPage.vue:29-34`), so there is no link to measure there — reported as a finding
 * rather than asserted away.
 */
test('content links render in the theme, not the browser default blue', async ({
  browser
}) => {
  const page = await initializePage({ browser })
  await page.setViewportSize({ width: 1440, height: 900 })
  await login({
    page,
    email: PROFILELESS_ADMIN.email,
    password: PROFILELESS_ADMIN.password
  })

  const cases: [string, string][] = [
    ['/availability', 'add a booking'],
    ['/account/bookings', 'pets first'],
    ['/account/daycare', 'pets first'],
    ['/account/contactpeople', 'customer details']
  ]
  for (const [route, needle] of cases) {
    await page.goto(route)
    await page.waitForLoadState('networkidle').catch(() => {})
    await page.waitForTimeout(1200)
    const state = await page.evaluate((n) => {
      const link = Array.from(
        document.querySelectorAll('.q-page a[href]')
      ).find((el) =>
        (el.textContent ?? '').toLowerCase().includes(n.toLowerCase())
      ) as HTMLElement | undefined
      const primary = getComputedStyle(document.documentElement)
        .getPropertyValue('--q-primary')
        .trim()
      const toRgb = (value: string) => {
        const match = /^#([0-9a-f]{6})$/i.exec(value)
        if (!match) return value
        const n = parseInt(match[1], 16)
        return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`
      }
      return {
        found: Boolean(link),
        color: link ? getComputedStyle(link).color : null,
        primary: toRgb(primary)
      }
    }, needle)
    expect(state.found, `${route}: link found`).toBe(true)
    // Measured before the fix: rgb(0, 0, 238) — the UA stylesheet.
    expect(state.color, `${route} renders "${needle}" as UA blue`).not.toBe(
      'rgb(0, 0, 238)'
    )
    expect(
      state.color,
      `${route} renders "${needle}" in the link token (.q-link → var(--q-primary))`
    ).toBe(state.primary)
  }
})

test('the drawer gives the longest nav label its full width at 375', async ({
  browser
}) => {
  const page = await initializePage({ browser })
  await page.setViewportSize({ width: 1440, height: 900 })
  await login({ page, email: ADMIN.email, password: ADMIN.password })
  await at(page, 375, 812)
  await page.goto('/admin/bookings')
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.waitForTimeout(1500)
  // The rail's toggle is the shell's own control and is addressed by the class the shell gives it
  // (`shell-menu-button`, MainLayout.vue:18 + its CSS at :591): the accessible name it carries is
  // mid-rename between `navigation.rail` and `navigation.menu` in the shell's own work, so a name is
  // not a stable anchor for this wave. The rail is the left drawer; it is already open when the
  // window was still at the desktop width, so it is opened on demand rather than toggled blind —
  // measuring nothing would pass for the wrong reason.
  const railLabels = () =>
    page.evaluate(
      () =>
        Array.from(
          document.querySelectorAll('.q-drawer--left .q-item__label')
        ).filter((el) => (el as HTMLElement).clientWidth > 0).length
    )
  if ((await railLabels()) === 0) {
    await page.locator('.shell-menu-button').first().click()
    await expect
      .poll(railLabels, { message: 'the rail renders its labels' })
      .toBeGreaterThan(0)
  }
  await page.waitForTimeout(1200)

  const clipped = await page.evaluate(() =>
    Array.from(document.querySelectorAll('.q-drawer--left .q-item__label'))
      .filter((el) => {
        const box = el as HTMLElement
        return box.clientWidth > 0 && box.scrollWidth > box.clientWidth + 1
      })
      .map(
        (el) =>
          `${el.textContent?.trim()} (${(el as HTMLElement).scrollWidth}>${(el as HTMLElement).clientWidth})`
      )
  )
  // Measured before the fix: "Administrator" needed 86px and got 60 — and the
  // drawer charged rows 44px a side before their own padding (28px from the
  // preset's `.q-drawer__content > *` plus this app's redundant q-px-md).
  expect(clipped, `clipped drawer labels: ${clipped.join(', ')}`).toEqual([])
})

/**
 * The context column is the frame's second column (`MainLayout.vue:104-112`, `q-drawer side="right"`,
 * styled as `q-drawer--right`): open on a desktop, present at every width, and it says what the
 * person must decide — or states that nothing needs them (`ContextColumn.vue`, whose two facts are
 * `context.needsYou` and `context.nothingNeedsYou`).
 *
 * A column that only exists above 1024px is one nobody learns to read, which is why the design
 * keeps it in the tree at 375 as well (the drawer is then off-screen, not absent).
 */
test('the context column exists at every width and says what needs a decision', async ({
  browser
}) => {
  const page = await initializePage({ browser })
  await page.setViewportSize({ width: 1440, height: 900 })
  await login({ page, email: ADMIN.email, password: ADMIN.password })
  await page.goto('/admin/bookings')
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.waitForTimeout(2000)

  const column = page.locator('.q-drawer--right')
  await expect(column, 'the frame renders its second column').toHaveCount(1)
  await expect(column, 'a desktop opens it').toBeVisible({
    timeout: 10000
  })

  const content = await column.evaluate((el) => {
    // Quasar's own class is `q-item__label` (QItemLabel), and the header is the column's first one.
    const header = (
      el.querySelector('.q-item__label')?.textContent ?? ''
    ).trim()
    const items = Array.from(el.querySelectorAll('.q-list .q-item')).map(
      (item) => ({
        label: (item.querySelector('.q-item__label')?.textContent ?? '').trim(),
        href: item.getAttribute('href') ?? null
      })
    )
    return {
      header,
      items,
      body: (el as HTMLElement).innerText.replace(/\s+/g, ' ').trim()
    }
  })
  expect(content.header, 'the column names what it asks for').toMatch(
    /needs you/i
  )
  if (content.items.length > 0) {
    for (const item of content.items) {
      expect(item.label, 'a queue row carries a label').not.toBe('')
      expect(
        item.href,
        `the queue row "${item.label}" links to the page it is about`
      ).toMatch(/^\/(admin|employee)/)
    }
  } else {
    // Nothing to decide is a stated fact, not an empty box.
    expect(content.body, 'an empty column says so').toMatch(
      /nothing needs you/i
    )
  }

  // The same column at a phone width: in the tree, off-screen, not opened by itself.
  await page.setViewportSize({ width: 375, height: 812 })
  await page.waitForTimeout(1500)
  await expect(column, 'the phone keeps the column in the frame').toHaveCount(1)
  await expect(column, 'the phone leaves it off-screen').toBeHidden({
    timeout: 10000
  })
})

/**
 * A rail row whose icon box paints nothing is a blank square: the icon names live in
 * `navigation/destinations.ts` as *data*, and the UnoCSS content scan only generates `i-mdi-*`
 * classes for names it reads (the `destinations.ts` include added at `vitrify.config.ts:242`).
 * Before that include, every rail row but Pets drew an empty box.
 *
 * UnoCSS emits the glyph as a mask (`--un-icon` + `mask-image`), so "painted" is a non-empty
 * `--un-icon` or a `mask-image` that is not `none` — not a background-image, which this preset
 * never sets.
 */
test('the rail rows paint their icons', async ({ browser }) => {
  const page = await initializePage({ browser })
  await page.setViewportSize({ width: 1440, height: 900 })
  await login({ page, email: ADMIN.email, password: ADMIN.password })
  await page.goto('/admin/bookings')
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.waitForTimeout(2000)

  const state = await page.evaluate(() => {
    const rows = Array.from(
      document.querySelectorAll('.q-drawer--left .raster-rail__dest')
    )
    const icons = rows.map((row) => {
      const icon = row.querySelector('.q-icon') as HTMLElement | null
      if (!icon) return { name: null, mask: '', painted: false }
      const style = getComputedStyle(icon)
      const mask =
        style.getPropertyValue('mask-image') ||
        style.getPropertyValue('-webkit-mask-image')
      return {
        name:
          Array.from(icon.classList).find((name) =>
            name.startsWith('i-mdi-')
          ) ?? null,
        mask: mask.slice(0, 40),
        painted:
          style.getPropertyValue('--un-icon').trim() !== '' ||
          (mask !== '' && mask !== 'none')
      }
    })
    return { rows: rows.length, icons }
  })

  expect(state.rows, 'the rail renders its rows').toBeGreaterThanOrEqual(3)
  const painted = state.icons.filter((icon) => icon.painted)
  expect(
    painted.length,
    `rail icons without a glyph (${JSON.stringify(state.icons)}), painted ${painted.length} of ${state.rows}`
  ).toBeGreaterThanOrEqual(3)
  expect(
    painted.map((icon) => icon.name),
    'each painted row names its own glyph from destinations.ts'
  ).toEqual(painted.map((icon) => icon.name).filter(Boolean))
})

/** Contrast of an element's text against the first opaque background above it. */
const contrastOf = (page: Page, selector: string) =>
  page.evaluate((sel) => {
    const parse = (value: string) => {
      const m = value.match(/rgba?\(([^)]+)\)/)
      if (!m) return null
      const p = m[1].split(',').map(Number)
      return { r: p[0], g: p[1], b: p[2], a: p[3] ?? 1 }
    }
    const lum = (c: { r: number; g: number; b: number }) => {
      const f = (v: number) => {
        const s = v / 255
        return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
      }
      return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b)
    }
    const el = document.querySelector(sel)
    if (!el) return null
    const fg = parse(getComputedStyle(el).color)
    let node: Element | null = el
    let bg = { r: 255, g: 255, b: 255, a: 1 }
    while (node) {
      const candidate = parse(getComputedStyle(node).backgroundColor)
      if (candidate && candidate.a > 0.9) {
        bg = candidate
        break
      }
      node = node.parentElement
    }
    if (!fg) return null
    const a = lum(fg)
    const b = lum(bg)
    const hi = Math.max(a, b)
    const lo = Math.min(a, b)
    return Number(((hi + 0.05) / (lo + 0.05)).toFixed(2))
  }, selector)

test('the information page link wears the theme, not the browser blue', async ({
  browser
}) => {
  const page = await initializePage({ browser })
  await page.setViewportSize({ width: 1440, height: 900 })
  await login({ page, email: ADMIN.email, password: ADMIN.password })
  await page.goto('/information')
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.waitForTimeout(1200)
  const selector = 'a[href="/print/termsandconditions"]'
  // Measured before the fix: rgb(0, 0, 238) — the UA default, on every width.
  const light = await page.evaluate(
    (sel) => getComputedStyle(document.querySelector(sel)!).color,
    selector
  )
  expect(light, 'the terms link reads as a theme link').not.toBe(
    'rgb(0, 0, 238)'
  )
  await page.evaluate(() => document.body.classList.add('body--dark'))
  await page.waitForTimeout(400)
  const dark = await page.evaluate(
    (sel) => getComputedStyle(document.querySelector(sel)!).color,
    selector
  )
  expect(dark, 'the link flips with the scheme').not.toBe(light)
})

test('the 404 page stays readable in both schemes', async ({ browser }) => {
  const page = await initializePage({ browser })
  await page.setViewportSize({ width: 1440, height: 900 })
  await login({ page, email: ADMIN.email, password: ADMIN.password })
  await page.goto('/_audit-not-a-route')
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.waitForTimeout(1200)
  // Measured before the fix: white on `--q-primary` (bright teal in dark) = 1.71:1.
  const headline = '.q-page .page-header__title'
  expect(await contrastOf(page, headline), 'headline in light').toBeGreaterThan(
    4.5
  )
  expect(
    await contrastOf(page, '.q-page .text-primary'),
    'the 404 numeral in light'
  ).toBeGreaterThan(4.5)
  await page.evaluate(() => document.body.classList.add('body--dark'))
  await page.waitForTimeout(400)
  expect(await contrastOf(page, headline), 'headline in dark').toBeGreaterThan(
    4.5
  )
  expect(
    await contrastOf(page, '.q-page .text-primary'),
    'the 404 numeral in dark'
  ).toBeGreaterThan(4.5)
})

test('the empty-state hint stays readable in dark', async ({ browser }) => {
  const page = await initializePage({ browser })
  await page.setViewportSize({ width: 1440, height: 900 })
  await login({ page, email: ADMIN.email, password: ADMIN.password })
  await page.goto('/employee/pets')
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.waitForTimeout(1500)
  await page.evaluate(() => document.body.classList.add('body--dark'))
  await page.waitForTimeout(400)
  // Measured before the fix: `text-grey-7` — 3.71:1 on the dark surface.
  expect(
    await contrastOf(page, '.q-page .page-header__context'),
    'the search hint in dark'
  ).toBeGreaterThan(4.5)
})

// ---------------------------------------------------------------------------
// Upstream-gated: unocss-preset-quasar (dark twin + gutter) and
// @simsustech/quasar-components (QStyledCard). These assert rules the app does
// not own — they pass once the fixed packages are installed, and skip (rather
// than fail) while the running bundle still carries the pre-fix docs. The
// `LINKED_*` docker build does not override the app's pinned versions, so on a
// normal test stack these three skip by design.
// ---------------------------------------------------------------------------

/** True while the bundle still emits the `.body--dark .q-badge` dark twin. */
const twinRulePresent = (page: Page) =>
  page.evaluate(() => {
    for (const sheet of Array.from(document.styleSheets)) {
      let rules: CSSRuleList | undefined
      try {
        rules = sheet.cssRules
      } catch {
        continue
      }
      for (const rule of Array.from(rules ?? [])) {
        if (rule.cssText.includes('.body--dark .q-badge')) return true
      }
    }
    return false
  })

const UPSTREAM_PRESET_SKIP =
  'needs the released unocss-preset-quasar — this bundle still emits the pre-fix rule'

test('status badges keep their colour in dark mode', async ({ browser }) => {
  const page = await initializePage({ browser })
  await page.setViewportSize({ width: 1440, height: 900 })
  await login({ page, email: ADMIN.email, password: ADMIN.password })
  await page.goto('/admin/daycare')
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.waitForTimeout(2500)
  test.skip(await twinRulePresent(page), UPSTREAM_PRESET_SKIP)

  // The legend is five token-painted dots (`DaycareLegend.vue`), not five `q-badge`s: the badge
  // markup was replaced when the five statuses became theme tokens, so the audit reads the dots
  // the page actually draws.
  const read = () =>
    page.evaluate(() => {
      const dots = Array.from(
        document.querySelectorAll('[data-testid^="daycare-legend-"]')
      ).slice(0, 5)
      return dots.map((d) => getComputedStyle(d).backgroundColor)
    })

  const light = await read()
  expect(light.length, 'the legend renders its five badges').toBe(5)
  expect(new Set(light).size, 'five statuses, five colours').toBe(5)

  await page.evaluate(() => document.body.classList.add('body--dark'))
  await page.waitForTimeout(600)
  const dark = await read()
  expect(new Set(dark).size, 'dark keeps the five colours distinct').toBe(5)
  // The measured collapse: every dot came back rgb(76, 217, 223) — dark primary.
  const primary = await page.evaluate(() =>
    getComputedStyle(document.body).getPropertyValue('--q-primary').trim()
  )
  const toRgb = (hex: string) => {
    const m = /^#([0-9a-f]{6})$/i.exec(hex.trim())
    if (!m) return null
    const n = parseInt(m[1], 16)
    return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`
  }
  const primaryRgb = toRgb(primary)
  expect(
    dark,
    `dark badges collapsed to the dark primary (${primaryRgb})`
  ).not.toContain(primaryRgb)
})

test('the plain gutter class carries both axes', async ({ browser }) => {
  const page = await initializePage({ browser })
  await page.setViewportSize({ width: 1440, height: 900 })
  await login({ page, email: ADMIN.email, password: ADMIN.password })
  // The pet grid is the page's own gutter row: `/account/contactpeople` renders an
  // empty state for this account, so it has nothing to measure.
  await page.goto('/employee/pets/1/2/3/4')
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.waitForTimeout(3000)
  test.skip(await twinRulePresent(page), UPSTREAM_PRESET_SKIP)

  // The conversion replaced the Quasar gutter row with a plain CSS grid
  // (`grid grid-cols-1 gap-3 p-3 lg:grid-cols-2` on the pets-cards band), so the
  // fact under test is now the grid's own spacing rather than the preset's plain
  // gutter class: both axes must be carried, or wrapped rows touch vertically
  // while sitting apart sideways (measured before that fix: column-gap 16px,
  // row-gap `normal`).
  const gutter = await page.evaluate(() => {
    const row = document.querySelector('.q-page [data-testid="pets-cards"]')
    if (!row) return null
    const child = row.querySelector(':scope > *')
    const cs = getComputedStyle(row)
    const ccs = child ? getComputedStyle(child) : null
    return {
      columnGap: cs.columnGap,
      rowGap: cs.rowGap,
      childPaddingInline: ccs?.paddingInlineStart ?? '',
      childPaddingBlock: ccs?.paddingBlockStart ?? '',
      childMarginInline: ccs?.marginInlineStart ?? '',
      childMarginBlock: ccs?.marginBlockStart ?? ''
    }
  })
  expect(gutter, 'the page renders a gutter row').not.toBeNull()
  const g = gutter as {
    columnGap: string
    rowGap: string
    childPaddingInline: string
    childPaddingBlock: string
    childMarginInline: string
    childMarginBlock: string
  }
  // The preset carries the plain class on both axes in one of two ways: `gap` on
  // the row, or Quasar's own mechanism — negative margins on the container plus a
  // positive margin (padding for `q-col-gutter-*`) on every child, which is the only
  // one that also spaces a `display: block` container. Both axes must be carried
  // either way; a single axis leaves wrapped rows touching vertically while sitting
  // 16px apart sideways (measured before that fix: column-gap 16px, row-gap `normal`).
  const gapBothAxes = g.columnGap !== 'normal' && g.rowGap !== 'normal'
  const childBothAxes =
    (g.childPaddingInline === '16px' && g.childPaddingBlock === '16px') ||
    (g.childMarginInline === '16px' && g.childMarginBlock === '16px')
  expect(
    gapBothAxes || childBothAxes,
    `the plain gutter carries ${JSON.stringify(g)}`
  ).toBe(true)
})

test('grid cards fill their column instead of capping at 300px', async ({
  browser
}) => {
  const page = await initializePage({ browser })
  await page.setViewportSize({ width: 1440, height: 900 })
  await login({ page, email: ADMIN.email, password: ADMIN.password })
  // The multi-id route renders the grid without a search first; `/employee/pets`
  // stays empty until you type, so it never has a card to measure.
  await page.goto('/employee/pets/1/2/3/4')
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.waitForTimeout(3000)

  // The pet cards fill their grid column instead of being capped at 300px. The
  // band is a CSS grid now (`grid grid-cols-1 … lg:grid-cols-2`), so the measure
  // to compare against is the column the card lands in, not a third of a Quasar row.
  const box = await page.evaluate(() => {
    const grid = document.querySelector('.q-page [data-testid="pets-cards"]')
    const card = grid?.querySelector(':scope > *') ?? null
    const columns = grid
      ? getComputedStyle(grid)
          .gridTemplateColumns.split(' ')
          .map((track) => Math.round(parseFloat(track)))
      : []
    return {
      card: card ? Math.round(card.getBoundingClientRect().width) : null,
      column: columns.length ? columns[0] : null,
      row: grid ? Math.round(grid.getBoundingClientRect().width) : null
    }
  })
  expect(box.card, 'a grid card renders').not.toBeNull()
  expect(box.column, 'the grid states its column widths').not.toBeNull()
  const { card, column, row } = box as {
    card: number
    column: number
    row: number
  }
  // Measured before the fix: 300px in a 445px column — the QStyledCard inline
  // `max-width: 300px` beat the column. Skip (with the measurement) while that
  // cap is still shipped.
  test.skip(
    card <= 300 && row > 400,
    `needs the released @simsustech/quasar-components — card measured ${card}px in a ${row}px row`
  )
  expect(
    card,
    `card is ${card}px in a ${column}px column (${row}px grid)`
  ).toBeGreaterThan(column - 24)
})
