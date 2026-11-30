import { describe, expect, it } from 'vitest'
import {
  BOOKING_ICON_COLOR,
  CUSTOMER_DAYCARE_SUBSCRIPTION_ICON_COLORS,
  CUSTOMER_DAYCARE_SUBSCRIPTION_ICONS,
  DAYCARE_DATE_COLORS,
  DAYCARE_DATE_BUTTON_BG_CLASSES,
  PET_CHIP_BADGE_COLORS
} from './configuration.js'
import { CUSTOMER_DAYCARE_SUBSCRIPTION_STATUS } from '@petboarding/tools/constants'

/**
 * `canceled` and `rejected` used to be the same red in every map, so the legend
 * showed two identical swatches; they now differ (red vs deep-orange). The other hues
 * stay as established: approved green, pending grey, standby yellow.
 */
/** `BOOKING_ICON_COLOR` is a Vue ref; the day maps are plain objects. */
const BOOKING_COLOR = BOOKING_ICON_COLOR.value

describe('booking and daycare status colours', () => {
  it('distinguishes canceled from rejected everywhere the pair is mapped', () => {
    expect(BOOKING_COLOR.rejected).not.toBe(BOOKING_COLOR.canceled)
    expect(DAYCARE_DATE_COLORS.rejected).not.toBe(DAYCARE_DATE_COLORS.canceled)
    expect(DAYCARE_DATE_BUTTON_BG_CLASSES.rejected.join()).not.toBe(
      DAYCARE_DATE_BUTTON_BG_CLASSES.canceled.join()
    )
  })

  it('keeps canceledoutsideperiod consistent with canceled', () => {
    expect(BOOKING_COLOR.canceledoutsideperiod).toBe(BOOKING_COLOR.canceled)
  })

  it('moves glyph colours to foreground tokens and status fills to fill tokens', () => {
    // A glyph sits *on* the surface, so it needs a value per scheme (dark-in-light,
    // bright-in-dark) — the opposite of a fill, which carries an ink. The light
    // halves keep the hues these had as palette names.
    expect(BOOKING_COLOR.approved).toBe('icon-approved')
    expect(BOOKING_COLOR.pending).toBe('icon-pending')
    expect(BOOKING_COLOR.standby).toBe('icon-standby')
    expect(BOOKING_COLOR.rejected).toBe('icon-rejected')
    // A fill carries the scheme, so it is a token plus the ink that sits on it:
    // the label used to inherit the theme's text colour, which measured
    // 1.04–1.45:1 on these fills in a dark theme.
    expect(DAYCARE_DATE_COLORS.approved).toBe('status-approved')
    expect(DAYCARE_DATE_BUTTON_BG_CLASSES.approved).toEqual([
      'bg-status-approved',
      'text-on-status-approved'
    ])
    expect(DAYCARE_DATE_BUTTON_BG_CLASSES.rejected).toEqual([
      'bg-status-rejected',
      'text-on-status-rejected'
    ])
    expect(DAYCARE_DATE_BUTTON_BG_CLASSES.pending).toEqual([
      'bg-status-pending',
      'text-on-status-pending'
    ])
    expect(DAYCARE_DATE_BUTTON_BG_CLASSES.standby).toEqual([
      'bg-status-standby',
      'text-on-status-standby'
    ])
  })

  it('keeps the pet chip badge hues distinct from one another', () => {
    const values = Object.values(PET_CHIP_BADGE_COLORS)
    expect(new Set(values).size).toBe(values.length)
  })

  it('maps a subscription glyph and colour for every status', () => {
    // A row that renders no glyph reads as "an icon is missing", so every status
    // has a value and the maps are exhaustive `Record<…>` — a new status fails
    // to compile until it is listed in both.
    const statuses = Object.values(CUSTOMER_DAYCARE_SUBSCRIPTION_STATUS)

    expect(Object.keys(CUSTOMER_DAYCARE_SUBSCRIPTION_ICONS).sort()).toEqual(
      [...statuses].sort()
    )
    expect(
      Object.keys(CUSTOMER_DAYCARE_SUBSCRIPTION_ICON_COLORS).sort()
    ).toEqual([...statuses].sort())

    const icons = statuses.map(
      (status) => CUSTOMER_DAYCARE_SUBSCRIPTION_ICONS[status]
    )
    expect(new Set(icons).size, 'no two statuses share a glyph').toBe(
      statuses.length
    )

    // Foreground tokens, not palette names: `positive` measured 2.51:1 on the
    // light paper surface, under the 3:1 floor for a non-text mark.
    for (const status of statuses) {
      expect(CUSTOMER_DAYCARE_SUBSCRIPTION_ICON_COLORS[status]).toMatch(
        /^icon-(approved|pending|canceled)$/
      )
    }
    expect(CUSTOMER_DAYCARE_SUBSCRIPTION_ICON_COLORS.open).toBe('icon-pending')
  })
})
