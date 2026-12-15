import { test, expect } from '@playwright/test'
import { initializePage, login } from '../setup'

/**
 * Layout and overlay polish (audit + probes): the app bar's reachability against
 * an open drawer (ADR 0007's amendment), the notify position vs the
 * footer, the month grids' horizontal-scroll affordance, and the pet legend fitting
 * its container at both viewports.
 */

const ADMIN = { email: 'admin@petboarding.app', password: 'qjiNWdT8L' }

/** Sign in at 1440, then resize — at 375px the drawer covers the header's Login affordance. */
async function loginAtMobile(
  page: import('@playwright/test').Page,
  email: string,
  password: string
) {
  await page.setViewportSize({ width: 1440, height: 900 })
  await login({ page, email, password })
  await page.setViewportSize({ width: 375, height: 812 })
}

/**
 * Which of the app bar's buttons the pointer actually reaches: `elementFromPoint`
 * at each one's centre. Scoped to the header of the layout that owns the drawer —
 * both carry `.q-header` wherever the shell is nested.
 */
const headerControlHits = async (page: import('@playwright/test').Page) => {
  // A Quasar loading backdrop would answer the probe instead of the layout, and
  // the app shows one after every navigation — wait it out before measuring.
  await page
    .waitForSelector('.q-loading__backdrop', {
      state: 'detached',
      timeout: 15_000
    })
    .catch(() => undefined)
  return page.evaluate(() => {
    const layout = document.querySelector('.q-drawer')?.closest('.q-layout')
    const buttons = Array.from(
      layout?.querySelectorAll('.q-header button') ?? []
    ) as HTMLElement[]
    const hittable: string[] = []
    const blocked: string[] = []
    let checked = 0
    for (const [i, el] of buttons.entries()) {
      const rect = el.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) continue
      checked++
      const hit = document.elementFromPoint(
        rect.x + rect.width / 2,
        rect.y + rect.height / 2
      )
      const reached = Boolean(
        hit && (hit === el || el.contains(hit) || hit.contains(el))
      )
      const label =
        el.getAttribute('aria-label') ?? el.textContent?.trim() ?? `#${i}`
      if (reached) hittable.push(label)
      else {
        // Name what is on top: the assertion's message has to diagnose itself.
        const over = hit
          ? `${hit.tagName.toLowerCase()}.${String(hit.className)
              .split(' ')
              .slice(0, 2)
              .join('.')}`
          : 'nothing (outside the viewport)'
        blocked.push(`${label} <- ${over}`)
      }
    }
    return { checked, hittable, blocked }
  })
}

/** The drawer closes by translating off to the left, so its box tells the state. */
const drawerIsOpen = (page: import('@playwright/test').Page) =>
  page.evaluate(() => {
    // The shell renders two drawers: the rail (`--left`, what the menu button toggles) and the
    // context column (`--right`). Only the rail is the subject here.
    const drawer = document.querySelector('.q-drawer--left')
    return drawer ? drawer.getBoundingClientRect().right > 1 : false
  })

const openDrawer = async (page: import('@playwright/test').Page) => {
  if (await drawerIsOpen(page)) return
  // The rail's toggle, addressed by the class the shell gives it (`.raster-layout__menu`,
  // MainLayout.vue:18): its accessible name is mid-rename in the shell's own work between
  // `navigation.rail` and `navigation.menu`, so a name is not a stable anchor for this wave.
  await page.locator('.raster-layout__menu').first().click()
  await page.waitForFunction(
    () => {
      const drawer = document.querySelector('.q-drawer--left')
      return !!drawer && drawer.getBoundingClientRect().right > 1
    },
    undefined,
    { timeout: 10_000 }
  )
}

const closeDrawer = async (page: import('@playwright/test').Page) => {
  if (!(await drawerIsOpen(page))) return
  // The shell renders no close control of its own — the menu button is under the overlay at this
  // width — so the rail shuts the way `onClickOutside` in MainLayout.vue listens for it: a click
  // outside the rail, which lands on Quasar's own scrim for the overlay drawer.
  await page
    .locator('.q-drawer__backdrop')
    .first()
    // Beyond the rail (232px wide at this viewport) but still on the scrim.
    .click({ position: { x: 340, y: 300 } })
  await page.waitForFunction(
    () => {
      const drawer = document.querySelector('.q-drawer--left')
      return !drawer || drawer.getBoundingClientRect().right <= 1
    },
    undefined,
    { timeout: 10_000 }
  )
}

/**
 * ADR 0007, amended 2026-10-05: the overlay drawer sits above both marginals —
 * `.q-drawer--on-top` 3000 and its scrim 2999 against `.q-header` 2000 — so while
 * the drawer is open the app bar behind it is dimmed and yields the pointer, and
 * is reachable again the moment it shuts.
 *
 * This is the same rule `quasar-testing-harness/tests/md3-layout.spec.ts`
 * asserts against the shell itself. Both flip the gate this test used to be —
 * "header controls are hittable at 375px" pinned the opposite ordering, which is
 * exactly what the amendment reversed.
 *
 * Goes red until `unocss-preset-quasar` is bumped past the changeset that ships
 * the amendment; the installed 0.6.0 still has the drawer at 1500.
 */
test('an open drawer owns the pointer over the header at 375px', async ({
  browser
}) => {
  const page = await initializePage({ browser })

  // Sign in at 1440, then resize — at 375px the drawer is open and its scrim
  // owns the pointer, so the header's Login affordance is not clickable there.
  await page.setViewportSize({ width: 1440, height: 900 })
  await login({ page, email: ADMIN.email, password: ADMIN.password })

  const desktop = await headerControlHits(page)
  expect(desktop.checked, 'the header renders its controls').toBeGreaterThan(0)
  expect(
    desktop.blocked,
    `header controls blocked without a drawer: ${desktop.blocked.join(', ')}`
  ).toEqual([])

  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/admin/bookings')
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(2000)

  // Drive both states instead of trusting the default: the rule is about the
  // drawer, not about where the app happens to start.
  await openDrawer(page)
  const open = await headerControlHits(page)
  expect(open.checked, 'the header renders its controls').toBeGreaterThan(0)
  expect(
    open.hittable,
    `reachable behind the open drawer: ${open.hittable.join(', ')}`
  ).toEqual([])

  await closeDrawer(page)
  const shut = await headerControlHits(page)
  expect(
    shut.blocked,
    `still blocked with the drawer shut: ${shut.blocked.join(', ')}`
  ).toEqual([])
})

test('drawer labels do not clip', async ({ browser }) => {
  const page = await initializePage({ browser })
  await page.setViewportSize({ width: 1440, height: 900 })
  await login({ page, email: ADMIN.email, password: ADMIN.password })
  await page.goto('/admin/bookings')
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(2000)

  // Measure every visible rail/drawer label: text must not be cut off in its box.
  const clipped = await page.evaluate(() => {
    const labels = Array.from(
      document.querySelectorAll('.q-drawer .q-item__label')
    ) as HTMLElement[]
    return labels
      .filter((el) => el.offsetWidth > 0 && el.scrollWidth > el.clientWidth + 1)
      .map(
        (el) =>
          `${el.textContent?.trim()} (${el.scrollWidth}>${el.clientWidth})`
      )
  })
  expect(clipped, `clipped drawer labels: ${clipped.join(', ')}`).toEqual([])
})

test('month grid scrolls horizontally instead of clipping', async ({
  browser
}) => {
  const page = await initializePage({ browser })
  await loginAtMobile(page, ADMIN.email, ADMIN.password)
  await page.goto('/admin/daycare')
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(3000)

  const state = await page.evaluate(() => {
    const scroller =
      (document.querySelector(
        '.q-calendar-month__body'
      ) as HTMLElement | null) ??
      (document.querySelector('.q-calendar-month') as HTMLElement | null)
    if (!scroller) return { found: false }
    const cs = getComputedStyle(scroller)
    return {
      found: true,
      overflowX: cs.overflowX,
      shadow: cs.boxShadow
    }
  })

  expect(state.found, 'the month grid renders').toBe(true)
  const s = state as { overflowX: string; shadow: string }
  const scrollable = s.overflowX === 'auto' || s.overflowX === 'scroll'
  const hasAffordance = s.shadow !== 'none' && s.shadow !== ''
  expect(
    scrollable || hasAffordance,
    `overflow-x=${s.overflowX} box-shadow=${s.shadow}`
  ).toBe(true)
})

/**
 * The pet legend fits its container at both viewports.
 *
 * The old scan swept every `.q-page .row`, so the 10px it reported at 375 (353 > 343) belonged to
 * the page header's action row — the date field plus Today, Tomorrow and print — and not to the
 * legend at all; that row's fix was dropping Tomorrow below 600px (`KennelLayout.vue:32-39`). It
 * also compared padding boxes: `scrollWidth` and `clientWidth` both *include* an element's
 * horizontal padding, so a box whose content fits can still read as "overflowing". The subject
 * named by the test is the legend — the `flex flex-wrap` row at `KennelLayout.vue:61-63`
 * (`PetLegend.vue:6`) — so this measures the legend's own rows as *content* boxes, each width with
 * its padding subtracted. A legend that genuinely does not fit still fails.
 */
test('pet legend fits its container at both viewports', async ({ browser }) => {
  const page = await initializePage({ browser })
  await login({ page, email: ADMIN.email, password: ADMIN.password })

  for (const width of [1440, 375]) {
    await page.setViewportSize({ width, height: 812 })
    await page.goto('/employee/kennellayout')
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(2500)

    const state = await page.evaluate(() => {
      // The legend has no class of its own, so it is found by its shape: a row whose every child is
      // a `flex` span carrying a colour badge. Take the narrowest match, which is the legend itself
      // rather than one of the containers above it.
      const legend = Array.from(document.querySelectorAll('.q-page div'))
        .filter((el) => {
          const children = Array.from(el.children) as HTMLElement[]
          return (
            children.length >= 6 &&
            children.every(
              (child) =>
                child.classList.contains('flex') &&
                child.querySelector('.q-badge')
            )
          )
        })
        .sort(
          (a, b) =>
            a.getBoundingClientRect().width - b.getBoundingClientRect().width
        )[0]
      if (!legend) return { found: false as const, over: [], text: '' }
      const contentBox = (el: HTMLElement) => {
        const style = getComputedStyle(el)
        const pad =
          parseFloat(style.paddingLeft) + parseFloat(style.paddingRight)
        return { scroll: el.scrollWidth - pad, box: el.clientWidth - pad }
      }
      const measured = [legend, ...Array.from(legend.children)]
        .map((el) => el as HTMLElement)
        .map((el) => ({
          text: (el.textContent ?? '').trim().slice(0, 24),
          ...contentBox(el)
        }))
      return {
        found: true as const,
        text: (legend.textContent ?? '').trim().slice(0, 60),
        over: measured.filter((box) => box.box > 0 && box.scroll > box.box + 1)
      }
    })

    expect(
      state.found,
      `E-stop: no legend row on /employee/kennellayout at ${width}px — ask, do not assert a negative`
    ).toBe(true)
    expect(
      state.over.map((box) => `${box.text}: ${box.scroll}>${box.box}`),
      `legend content wider than its content box at ${width}px (${state.text})`
    ).toEqual([])
  }
})

/**
 * Reported: on pet labels the search bar and print button were misaligned — the preset
 * emitted `.q-field`/`.q-select` with `flex-direction: column`, but the field's children
 * are siblings, so `PetSelect`'s `#before` marginal stacked above the inner and the field
 * grew to 112px. Preset fix: `field-root-lays-out-as-row`.
 */
test('the labels search field sits on the toolbar centre line', async ({
  browser
}) => {
  const page = await initializePage({ browser })
  await page.setViewportSize({ width: 1440, height: 900 })
  await login({ page, email: ADMIN.email, password: ADMIN.password })
  await page.goto('/employee/labels/pets', { waitUntil: 'commit' })
  await page.waitForSelector('.q-page .q-field__control', { timeout: 20000 })
  await page.waitForTimeout(1200)

  const state = await page.evaluate(() => {
    const field = document.querySelector('.q-page .q-field') as HTMLElement
    const control = field.querySelector('.q-field__control') as HTMLElement
    const button = field.parentElement?.querySelector('.q-btn') ?? null
    const centre = (el: Element) => {
      const rect = el.getBoundingClientRect()
      return rect.y + rect.height / 2
    }
    return {
      direction: getComputedStyle(field).flexDirection,
      fieldH: Math.round(field.getBoundingClientRect().height),
      controlH: Math.round(control.getBoundingClientRect().height),
      delta: button ? Math.round(centre(button) - centre(control)) : null
    }
  })

  // One row: no marginal stacked above the control (was 112 vs 56).
  expect(
    state.fieldH,
    `the field is ${state.fieldH}px for a ${state.controlH}px control (direction=${state.direction})`
  ).toBeLessThanOrEqual(state.controlH + 1)
  // The button and the input share a centre line (was 28px apart).
  expect(
    Math.abs(state.delta ?? 0),
    `print button is ${state.delta}px off the search field's centre`
  ).toBeLessThanOrEqual(1)
})

/**
 * The rail rests expanded on a desktop (DESIGN.md §Navigation: "≥1024 rests it **expanded**: the
 * grouped rows are the navigation"); the bar's toggle — `.raster-layout__menu` (`MainLayout.vue:18`,
 * wired to `toggleLeftDrawer`) — collapses it to the icon rail and expands it back. Both halves of
 * that contract are asserted here, on the administrator's rail: five destinations in the two groups
 * `BACK_OFFICE` and `SETTINGS` (`navigation/destinations.ts`).
 *
 * The old assertion read the opposite design ("icon-only, no labels") and the design is not moving.
 */
test('the rail rests expanded and the toggle collapses it, neither clipping at 1440', async ({
  browser
}) => {
  const page = await initializePage({ browser })
  await page.setViewportSize({ width: 1440, height: 900 })
  await login({ page, email: ADMIN.email, password: ADMIN.password })
  await page.goto('/admin/bookings')
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(2000)

  const rail = () =>
    page.evaluate(() => {
      const drawer = document.querySelector('.q-drawer--left')
      if (!drawer)
        return {
          found: false as const,
          rows: 0,
          groups: 0,
          miniRows: 0,
          clipped: [] as string[]
        }
      const rows = Array.from(
        drawer.querySelectorAll('.raster-rail__dest')
      ) as HTMLElement[]
      const miniRows = Array.from(
        drawer.querySelectorAll('.navigation-rail__item')
      ) as HTMLElement[]
      // The drawer's own body, not a row: a row that is wider than the drawer clips, and a drawer
      // that is wider than its box clips every row it carries.
      const body = drawer.querySelector(
        '.q-drawer__content'
      ) as HTMLElement | null
      const boxes = [
        ...rows,
        ...(body ? [body] : []),
        ...(body
          ? (Array.from(
              body.querySelectorAll('.q-item__label')
            ) as HTMLElement[])
          : [])
      ]
      return {
        found: true as const,
        rows: rows.filter((el) => el.clientWidth > 0).length,
        groups: drawer.querySelectorAll('.raster-rail__group').length,
        miniRows: miniRows.filter((el) => el.clientWidth > 0).length,
        clipped: boxes
          .filter(
            (el) => el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1
          )
          .map(
            (el) =>
              `${(el.textContent ?? '').trim().slice(0, 20)} (${el.scrollWidth}>${el.clientWidth})`
          )
      }
    })

  const expanded = await rail()
  expect(
    expanded.found,
    'E-stop: the rail is missing — ask, do not assert a negative'
  ).toBe(true)
  expect(
    expanded.rows,
    'the rail rests expanded with one labelled row per destination (MainLayout.vue:64-84)'
  ).toBeGreaterThanOrEqual(5)
  expect(
    expanded.groups,
    'the expanded rail labels its groups FRONT DESK / BACK OFFICE / SETTINGS'
  ).toBeGreaterThanOrEqual(1)
  expect(
    expanded.clipped,
    'no rail row or label clips its box at 1440'
  ).toEqual([])

  // Collapse: the bar's toggle swaps the drawer's content for the icon-only `#mini` slot
  // (MainLayout.vue:53-55 → NavigationRail.vue).
  await page.locator('.raster-layout__menu').first().click()
  await expect
    .poll(async () => (await rail()).rows, {
      message: 'the toggle collapses the rail to icons'
    })
    .toBe(0)
  const collapsed = await rail()
  expect(
    collapsed.miniRows,
    'the collapsed rail still renders every destination as an icon row'
  ).toBeGreaterThanOrEqual(5)

  // Expand again: the same control, the same drawer, the labelled rows back.
  await page.locator('.raster-layout__menu').first().click()
  await expect
    .poll(async () => (await rail()).rows, {
      message: 'the toggle expands the rail back'
    })
    .toBeGreaterThanOrEqual(5)
})
