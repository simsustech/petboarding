import { describe, expect, it } from 'vitest'
import { createApp, h, type App } from 'vue'
import * as QuasarClient from 'quasar/dist/quasar.client.js'
import { CUSTOMER_DAYCARE_SUBSCRIPTION_STATUS } from '@petboarding/tools/constants'
import CustomerDaycareSubscriptionsList from './CustomerDaycareSubscriptionsList.vue'

/**
 * The client build is imported by path on purpose: `vitrify test` resolves the
 * bare `quasar` specifier to the SSR build (its `node` export condition), which
 * refuses to install outside an `ssrContext`. `@quasar/vite-plugin` is what
 * normally sets that alias, and this app does not load it.
 */
const Quasar = (QuasarClient as Record<string, unknown>).Quasar as {
  install: (app: App) => void
}
const components = [
  'QList',
  'QItem',
  'QItemLabel',
  'QItemSection',
  'QIcon',
  'QToggle',
  'QExpansionItem',
  'QBtn',
  'QMenu',
  'QAvatar',
  'QChip',
  'QTooltip'
]

const render = (status: CUSTOMER_DAYCARE_SUBSCRIPTION_STATUS) => {
  const el = document.createElement('div')
  document.body.appendChild(el)
  const app = createApp({
    render: () =>
      h(CustomerDaycareSubscriptionsList, {
        modelValue: [
          {
            id: 1,
            status,
            effectiveDate: '2026-01-01',
            expirationDate: '2026-12-31',
            daycareSubscriptionId: 1,
            isActive: true,
            numberOfDaysUsed: 0,
            numberOfDaysRemaining: 10,
            daycareSubscription: {
              description: 'Ten days',
              numberOfDays: 10
            }
          }
        ]
      })
  })
  Quasar.install(app)
  for (const name of components) {
    const component = (QuasarClient as Record<string, unknown>)[name]
    if (component) app.component(name, component as never)
  }
  app.mount(el)
  return el
}

describe('customer daycare subscription row', () => {
  // The header used to render a glyph for `paid` only, so an unpaid (`open`) or
  // canceled pack showed an empty avatar section — read as "an icon is missing".
  it.each(Object.values(CUSTOMER_DAYCARE_SUBSCRIPTION_STATUS))(
    'renders a glyph for the %s status',
    (status) => {
      const el = render(status)
      const avatar = el.querySelector('.q-item__section--avatar')

      expect(avatar, `${status} renders an avatar section`).not.toBeNull()
      const icon = avatar?.querySelector('.q-icon')

      expect(icon, `${status} renders an icon`).not.toBeNull()
      expect(icon?.getAttribute('data-testid')).toBe(
        `daycare-subscription-icon-${status}`
      )
      // A label, not a bare mark: an icon alone cannot say why a row is unpaid.
      expect(icon?.getAttribute('aria-label')?.length).toBeGreaterThan(0)
    }
  )

  it('gives each status its own glyph and colour', () => {
    const icons = Object.values(CUSTOMER_DAYCARE_SUBSCRIPTION_STATUS).map(
      (status) => {
        const icon = render(status).querySelector('.q-icon')
        return {
          name: [...(icon?.classList ?? [])].find((cls) =>
            cls.startsWith('i-mdi-')
          ),
          color: [...(icon?.classList ?? [])].find((cls) =>
            cls.startsWith('text-icon-')
          )
        }
      }
    )

    expect(new Set(icons.map(({ name }) => name)).size).toBe(icons.length)
    expect(new Set(icons.map(({ color }) => color)).size).toBe(icons.length)
  })
})
