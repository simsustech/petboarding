<template>
  <!-- The shell is Raster's, not the kit's: the rail's width, row height and active marker are
       design decisions, and inheriting them from Md3Layout meant inheriting MD3's chrome.
       It renders from the first frame: a shell held back until `onMounted` is a shell the server
       never sends, so the page arrives with an empty body and the client hydrates a markup it has
       to invent — measured as "Hydration completed but contains mismatches" on every route. -->
  <!-- The frame is the kit's: `RasterLayout` states the measure and the behaviour every Raster app
       shares (the toggle, the rail's two widths, the always-present second column, the footer's
       place in Quasar's layout order), and this layout supplies what only this app knows — the
       destinations with their groups and counts, the role switch, the account's own context items,
       and the phone projection. A shell that re-implemented the frame was one more place for the
       server's render and the client's to disagree. -->
  <raster-layout
    :rail-width="232"
    :rail-mini-width="64"
    :context-width="320"
    :context-title="lang.context.needsYou"
    class="shell-frame"
  >
    <template #header-toolbar>
      <q-toolbar-title
        class="shell-toolbar-title"
        :class="{ 'shell-toolbar-title--owned': route.meta?.pageHeader }"
      >
        {{ title }}
      </q-toolbar-title>
      <q-space />
      <user-menu-button
        v-if="user"
        :aria-label="lang.account.title"
        color="accent"
        :user-route="userRoute"
        :icons="{ person: 'i-mdi-person' }"
        @sign-out="logout"
      />
      <login-button v-else color="accent" @click="login" />
      <shell-more-menu v-model:locale="locale" />
    </template>

    <!-- Above the rows: whose account this is, and which role's rail is on screen. -->
    <template #drawer-header>
      <role-switch
        v-if="user"
        :roles="user.roles"
        :model-value="activeRole"
        @update:model-value="setActiveRole"
      />
    </template>

    <template #drawer>
      <q-scroll-area class="col">
        <q-list class="raster-rail__list">
          <template v-for="entry in railGroups" :key="entry.group">
            <q-item-label
              v-if="groupLabel(entry.group)"
              header
              class="raster-rail__group"
            >
              {{ groupLabel(entry.group) }}
            </q-item-label>
            <q-item
              v-for="destination in entry.destinations"
              :key="destination.to"
              clickable
              :to="destination.to"
              class="raster-rail__dest"
              :class="{
                'raster-rail__dest--active': isActive(destination.to)
              }"
            >
              <q-item-section avatar>
                <q-icon :name="destination.icon" size="16px" />
              </q-item-section>
              <q-item-section>
                <q-item-label>{{ labelOf(destination) }}</q-item-label>
              </q-item-section>
              <q-item-section v-if="badgeFor(destination.to)" side>
                <span class="raster-rail__count">{{
                  badgeFor(destination.to)
                }}</span>
              </q-item-section>
            </q-item>
          </template>
        </q-list>
      </q-scroll-area>
      <div v-if="!configuration.HIDE_BRANDING" class="raster-rail__brand">
        <petboarding-icon size="sm" />
        <span>Petboarding</span>
      </div>
    </template>

    <!-- The icon-only projection of the same rail, which the frame shows when it is collapsed. -->
    <template #drawer-mini>
      <navigation-rail :role="signedInRole" />
    </template>

    <!-- The frame prints the column's title; this supplies the body. A route may name a
         `context` component of its own — then that screen's facts replace the shell's list. -->
    <template #context>
      <context-column
        headless
        :title="lang.context.needsYou"
        :empty="lang.context.nothingNeedsYou"
        :items="needsYou"
        :own-body="ownContextBody"
      >
        <router-view v-if="hasRouteContext" name="context" />
        <customer-context-items
          v-else-if="activeRole === 'customer'"
          :empty="lang.context.nothingNeedsYou"
        />
      </context-column>
    </template>

    <!-- The phone projection of the rail: the active role's destinations plus More. A footer only
         exists on a phone; above the breakpoint the rail is already on screen. -->
    <template #footer>
      <div class="lt-md raster-phone-footer">
        <navigation-bar
          :role="signedInRole"
          :account-roles="user?.roles as Role[] | undefined"
        />
      </div>
    </template>

    <template #heading>
      <!-- Pages that render <page-header> declare meta.pageHeader and own the h1; every other
           route keeps this one, so a route has exactly one. -->
      <h1
        v-if="
          !route.meta?.pageHeader && (route.meta?.lang || route.path === '/')
        "
        class="sr-only"
      >
        {{ title }}
      </h1>
    </template>

    <router-view />
    <!-- One polite live region for the shell; pages feed it with `announce()` after a write. -->
    <status-region :message="announcement" />
  </raster-layout>
</template>

<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue'
import { useQuasar } from 'quasar'
import {
  LoginButton,
  UserMenuButton
} from '@simsustech/quasar-components/authentication'
import { QLanguageSelect } from '@simsustech/quasar-components'
import { RasterLayout } from '@simsustech/quasar-components/raster'
import { useOAuthClient, userRouteKey, user, oAuthClient } from '../oauth.js'
import { useRoute, useRouter } from 'vue-router'
import { useLang, loadLang } from '../lang/index.js'
import {
  useConfiguration,
  languageImports,
  languageLocales,
  quasarLanguageMap
} from '../configuration.js'
import PetboardingIcon from '../components/PetboardingIcon.vue'
import StatusRegion from '../components/States/StatusRegion.vue'
import { announcement } from '../announce.js'
import {
  loadLang as loadComponentsFormLang,
  type Locales
} from '@simsustech/quasar-components/form'
import { loadLang as loadModularApiQuasarComponentsCheckoutLang } from '@modular-api/quasar-components/checkout'
import NavigationRail from './NavigationRail.vue'
import NavigationBar from './NavigationBar.vue'
import RoleSwitch from './RoleSwitch.vue'
import ContextColumn, {
  type ContextItem
} from '../components/shell/ContextColumn.vue'
import ShellMoreMenu from '../components/shell/ShellMoreMenu.vue'
import CustomerContextItems from '../components/shell/CustomerContextItems.vue'
import {
  GROUP_LABEL_KEY,
  groupedDestinations,
  HOME,
  type NavGroup,
  labelFor,
  normalizeRole,
  type Destination,
  type Role
} from '../navigation/destinations.js'

import { useAdminGetBookingsCount } from '../queries/admin/booking.js'
import { useAdminGetDaycareCount } from '../queries/admin/daycare.js'
import { useAdminSlimfactHealthCheckQuery } from 'src/queries/admin/slimfact.js'

const router = useRouter()
const route = useRoute()
const lang = useLang()
const $q = useQuasar()

// The frame — the rail's open/mini state, the second column's own open state, the toggle and the
// measure — belongs to `RasterLayout` in the kit. The shell keeps only what the frame cannot know:
// what the rail lists, which role is active, and what the second column says.

/**
 * Whether the current route contributes the column's body. Read from the matched record once, so
 * the column renders the same on every navigation that changes it.
 */
const hasRouteContext = computed(() =>
  Boolean(route.matched.at(-1)?.components?.context)
)
const ownContextBody = computed(
  () => hasRouteContext.value || activeRole.value === 'customer'
)

const isActive = (to: string) =>
  to === '/' ? route.path === '/' : route.path.startsWith(to)

// A label is optional: the signed-out drawer shows a single Home destination under a group that no
// role owns, and reading `GROUP_LABEL_KEY` for it returned `undefined` — `labelFor` then called
// `undefined.split`, which threw on first paint and stopped the layout before the page rendered.
// The expanded rail never ran this path before, because the app opened collapsed.
const groupLabel = (group: NavGroup): string => {
  const key = GROUP_LABEL_KEY[group]
  if (!key) return ''
  return String(labelFor(lang.value as unknown as Record<string, unknown>, key))
}

const labelOf = (destination: Destination) =>
  labelFor(
    lang.value as unknown as Record<string, unknown>,
    destination.labelKey
  )

/** Active role, persisted per account so the rail and the bar re-render for it. */
const roleStorageKey = computed(() => {
  // Keyed per account so two accounts on one browser do not share a role choice.
  const account = user.value as { sub?: string; id?: string } | undefined
  // v2: the default changed from administrator to employee for a two-role account, so a value
  // stored before that would keep showing the back office to a front-desk user.
  return `activeRole:v2:${account?.sub ?? account?.id ?? 'anonymous'}`
})
const activeRole = ref<Role>('employee')
const storedRole = computed(() => $q.localStorage.getItem(roleStorageKey.value))

const initActiveRole = () => {
  const stored = storedRole.value as Role | null
  const roles = (user.value?.roles ?? []) as Role[]
  // Staff work wins the tie: an account that holds both roles spends its day on the front desk and
  // visits the back office to decide, so the rail opens on Front desk and the switch reaches the rest.
  // Defaulting to 'administrator' hid every daily destination behind a switch (found in review).
  const preferred: Role = roles.includes('employee')
    ? 'employee'
    : roles.includes('administrator')
      ? 'administrator'
      : roles.includes('customer')
        ? 'customer'
        : // No staff role at all: a plain customer must never be handed the front-desk rail.
          // The old fallback was 'employee', which put Agenda, Kennel layout and the whole desk
          // in front of a person who can only read their own account (`test2` showed exactly that).
          'customer'
  activeRole.value = normalizeRole(
    stored && roles.includes(stored) ? stored : preferred
  )
}

const setActiveRole = (role: Role) => {
  activeRole.value = normalizeRole(role)
  $q.localStorage.set(roleStorageKey.value, activeRole.value)
}

/** Undefined while signed out; the rail and bar then show Home only. */
const signedInRole = computed<Role | undefined>(() =>
  user.value ? activeRole.value : undefined
)

const railGroups = computed(() => {
  const groups = groupedDestinations(signedInRole.value)
  // Signed out: Home only, so the drawer is never an empty panel.
  return groups.length > 0
    ? groups
    : [{ group: 'OPERATE' as const, destinations: [HOME] }]
})

/**
 * What the person is being asked to decide, in the frame's own words. Today that is the two
 * approval queues a back office runs; a front-desk account has none, and the column says so rather
 * than showing an empty panel. A record page will pass its own items here.
 */
const needsYou = computed<ContextItem[]>(() => {
  const items: ContextItem[] = []
  if (numberOfPendingBookings.value > 0) {
    items.push({
      to: '/admin/bookings',
      label: lang.value.context.approvals,
      count: numberOfPendingBookings.value
    })
  }
  if (numberOfPendingDaycareDates.value > 0) {
    items.push({
      to: '/admin/daycare',
      label: lang.value.context.daycareConfirmations,
      count: numberOfPendingDaycareDates.value
    })
  }
  return items
})

const badgeFor = (to: string): number | undefined => {
  if (to === '/admin/bookings' && numberOfPendingBookings.value > 0)
    return numberOfPendingBookings.value
  if (to === '/admin/daycare' && numberOfPendingDaycareDates.value > 0)
    return numberOfPendingDaycareDates.value
  return undefined
}

const login = () => {
  if (oAuthClient.value) oAuthClient.value.signIn({})
}

const logout = () => {
  if (oAuthClient.value) oAuthClient.value.signOut({})
}

const userRoute = {
  name: userRouteKey
}

const title = computed(() => {
  // A key without a title (or no key at all) falls back to the site name, never blank.
  const key = route.meta?.lang
  const entry = key ? (lang.value as Record<string, unknown>)[key] : undefined
  if (entry && typeof entry === 'object' && 'title' in entry) {
    const value = (entry as { title?: string }).title
    if (value) return value
  }
  return configuration.value.TITLE
})

const locale = ref<Locales>($q.lang.isoName as Locales)
const updateLocale = (val: Locales) => {
  locale.value = val
  $q.localStorage.set('locale', val)
}

watch(locale, (newVal, oldVal) => {
  const quasarLang = quasarLanguageMap[newVal]
  if (quasarLang && newVal !== oldVal) {
    loadLang(quasarLang)
    loadComponentsFormLang(quasarLang)
    loadModularApiQuasarComponentsCheckoutLang(quasarLang)

    // @ts-expect-error string
    languageImports.value[quasarLang]().then((lang) => {
      $q.lang.set(lang.default)
    })
  }
})

// The deployment configuration is loaded by the router's first navigation (it must be
// present before the first render, so no layout awaits it), but the layout still reads
// it: the title fallback, the branding switch and the support e-mail row.
const configuration = useConfiguration()
const accountExpansionItemRef = ref()
const employeeExpansionItemRef = ref()
const adminExpansionItemRef = ref()

const {
  bookingsCount: numberOfPendingBookings,
  refetch: refetchBookingsCount
} = useAdminGetBookingsCount()
const {
  daycareCount: numberOfPendingDaycareDates,
  refetch: refetchDaycareCount
} = useAdminGetDaycareCount()
const {
  data: slimfactData,
  error: slimfactError,
  refetch: refetchSlimfactHealthCheck
} = useAdminSlimfactHealthCheckQuery()

watch(user, async () => {
  initActiveRole()
  if (user.value?.roles?.includes('administrator')) {
    await refetchBookingsCount()
    await refetchDaycareCount()
  }
})

const authenticatedRoutes = ['/account', '/employee', '/admin', '/user']
const isAuthenticatedRoute = (route: string) => {
  return authenticatedRoutes.some((authenticatedRoute) =>
    route.includes(authenticatedRoute)
  )
}

onMounted(async () => {
  if (__IS_PWA__) {
    await import('../pwa.js')
  }

  if ($q.localStorage.getItem('locale'))
    locale.value = $q.localStorage.getItem('locale') as Locales

  if (!import.meta.env.SSR) {
    await useOAuthClient()
    await oAuthClient.value?.getUserInfo()
    try {
    } catch (e) {
      console.error(e)
    }
  }

  if (oAuthClient.value?.getAccessToken()) {
    user.value = await oAuthClient.value?.getUser()
    if (!user.value && isAuthenticatedRoute(route.path))
      router.push({ path: '/' })
  } else if (isAuthenticatedRoute(route.path)) {
    router.push({ path: '/' })
  }

  if (user.value?.roles.includes('administrator')) {
    if (configuration.value.INTEGRATIONS?.slimfact?.host) {
      await refetchSlimfactHealthCheck()
      if (
        slimfactError.value ||
        slimfactData?.value.exp - new Date().getTime() / 1000 < 604800

        // slimfactError.value?.message === 'UNAUTHORIZED'
      ) {
        $q.loading.show({
          message: `${lang.value.redirecting}...`,
          boxClass: 'bg-grey-2 text-gray-9',
          spinnerColor: 'primary'
        })
        setTimeout(() => {
          $q.loading.hide()
          router.push({ name: 'integrations' })
        }, 1000)
      }
    }
  }

  initActiveRole()
})
</script>

<style>
/*
 * Layering is owned upstream now — unocss-preset-quasar ADR 0007 orders
 * marginals 2000 < overlay drawer 3000 (scrim 2999) < menus/dialogs 6000, so an
 * open drawer dims the app bar rather than sitting under it (ADR 0007, amended
 * 2026-10-05). Do not re-add z-index overrides here; a conflict belongs upstream.
 */

/*
 * Geometry, not layering: at mobile the drawer renders open and spans 0..812, so
 * start it below the 50px app bar to keep both rows reachable (MD3: top app bar
 * above the navigation drawer).
 */
@media (max-width: 599px) {
  .q-drawer--fixed {
    top: 50px !important;
  }
}

/* ------------------------------------------------------------------ the rail
 *
 * Raster's own measure, not the kit's: a 244px rail that collapses to 64px, 30px rows, the group
 * label in the overline voice, and a 2px inset marker for the current destination. Every number here
 * is a role from the style (rule height, body size, radii) rather than a value of its own; the two
 * widths are the shell's only literals and are stated once.
 */
/* The frame's head row holds the close control and whatever the app puts beside it (here the role
   switch). It lays them out and lets the app's block shrink: a fixed-width child beside a 28px
   button clipped by three pixels at 1440 (measured). */
.raster-layout__head {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 4px 4px 8px;
}
.raster-layout__head > * {
  min-width: 0;
}
.raster-layout__rail {
  background: var(--q-surface-container-low, transparent);
}
.raster-rail__list {
  padding: 4px 0 8px;
}
.raster-rail__group {
  padding: 10px 14px 4px;
  font: 600 10px/1.6 var(--q-font-family, system-ui);
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--q-on-surface-variant, currentColor);
  min-height: 0;
}
.raster-rail__dest {
  min-height: 30px;
  padding: 0 12px;
  margin: 0 6px;
  border-radius: var(--q-radius-sm, 3px);
  font: 500 13px/1 var(--q-font-family, system-ui);
  color: var(--q-on-surface, currentColor);
}
.raster-rail__dest .q-item__section--avatar {
  min-width: 22px;
  color: var(--q-on-surface-variant, currentColor);
}
.raster-rail__dest--active {
  background: var(--q-surface, transparent);
  box-shadow: inset 2px 0 0 0 var(--q-primary);
}
.raster-rail__dest--active .q-item__section--avatar {
  color: var(--q-primary);
}
.raster-rail__count {
  font: 600 11px/1 var(--q-font-family, system-ui);
  font-variant-numeric: tabular-nums;
  color: var(--q-on-surface-variant, currentColor);
}
.raster-rail__brand {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px 14px;
  font: 500 11px/1.2 var(--q-font-family, system-ui);
  color: var(--q-on-surface-variant, currentColor);
}
/* The frame's footer element is Quasar's own; it exists only where a phone can see it. */
.raster-layout__footer {
  display: none;
}
@media (max-width: 1023.98px) {
  .raster-layout__footer {
    display: block;
  }
}
.raster-phone-footer {
  border-top: 1px solid var(--q-outline-variant, currentColor);
}
</style>

<style>
/* The shell's responsive chrome, stated as CSS so the server's render and the client's hydration
   agree: `$q.screen` has no viewport on the server, and a render that branches on it mismatches on
   every route that wears the shell.
   The rail's toggle is in the bar at every width: above its breakpoint it expands the mini rail, and
   below it the drawer becomes Quasar's own overlay. A toggle that only exists on a phone leaves the
   600–1023 rail with no way to open at all. Its box is 44px because the hit-area rule is ≥44px at
   ≤1023 (contract §4.1) and a 28px dense round button fails the phone guard on its own.
   lt-md (< 1024px) sets the route's title in the bar; at md+ a page with its own head band owns it. */
/* The frame's toggle, which the kit renders as `raster-layout__menu`: 44px at ≤1023 so the phone's
   only way into the rail is a target a thumb can hit. */
.raster-layout__menu,
.shell-menu-button {
  min-width: 44px;
  min-height: 44px;
  width: 44px;
  height: 44px;
}
@media (min-width: 1024px) {
  .shell-toolbar-title--owned {
    display: none;
  }
}

/* A touch screen reaches a control with a thumb: every header control is a 44px target there,
   whatever its visual box (contract §4.1's rule, applied where the bar is the only chrome). */
@media (max-width: 599.98px) {
  .q-header .q-btn {
    min-height: 44px;
    min-width: 44px;
  }
}
</style>
