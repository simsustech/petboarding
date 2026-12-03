<template>
  <md3-layout :ready="ready">
    <template #header-toolbar>
      <q-toolbar-title> {{ title }} </q-toolbar-title>

      <user-menu-button
        v-if="user"
        :aria-label="lang.account.title"
        color="accent"
        :user-route="userRoute"
        :icons="{ person: 'i-mdi-person' }"
        @sign-out="logout"
      />
      <login-button v-else color="accent" @click="login" />
      <q-btn icon="i-mdi-more-vert" flat :aria-label="lang.moreOptions">
        <q-menu>
          <q-list>
            <q-item clickable href="/print/termsandconditions" target="_blank">
              <q-item-section avatar>
                <q-icon name="i-mdi-document" />
              </q-item-section>
              <q-item-section>
                <q-item-label>
                  {{ lang.termsAndConditions }}
                </q-item-label>
              </q-item-section>
            </q-item>
            <q-item clickable href="/print/privacypolicy" target="_blank">
              <q-item-section avatar>
                <q-icon name="i-mdi-document" />
              </q-item-section>
              <q-item-section>
                <q-item-label>
                  {{ lang.privacyPolicy }}
                </q-item-label>
              </q-item-section>
            </q-item>

            <q-item
              :href="`https://www.petboarding.app/${$q.lang.isoName === 'en-US' ? '' : $q.lang.isoName.slice(0, 2)}/guide/`"
              target="_blank"
            >
              <q-item-section avatar>
                <q-icon name="i-mdi-link" />
              </q-item-section>
              <q-item-section>
                <q-item-label>{{ lang.documentation }}</q-item-label>
              </q-item-section>
            </q-item>
            <q-item v-if="configuration.SUPPORT_EMAIL">
              <q-item-section avatar>
                <q-icon name="i-mdi-email" />
              </q-item-section>
              <q-item-section>
                <q-item-label>
                  {{ configuration.SUPPORT_EMAIL }}
                </q-item-label>
              </q-item-section>
            </q-item>

            <q-language-select
              :model-value="locale"
              @update:model-value="updateLocale"
              :language-imports="languageImports"
              :locales="languageLocales"
              is-item
            />
            <q-item>
              <q-item-section>
                <q-item-label>
                  {{ lang.darkMode }}
                </q-item-label>
              </q-item-section>
              <q-item-section side>
                <q-toggle
                  :model-value="$q.dark.isActive"
                  checked-icon="i-mdi-moon-and-stars"
                  unchecked-icon="i-mdi-brightness-7"
                  size="2em"
                  @update:model-value="$q.dark.set"
                />
              </q-item-section>
            </q-item>
          </q-list>
        </q-menu>
      </q-btn>
    </template>

    <template #heading>
      <!-- Pages that render <page-header> declare meta.pageHeader and own the h1;
           every other route keeps this one, so a route has exactly one. -->
      <h1
        v-if="
          !route.meta?.pageHeader && (route.meta?.lang || route.path === '/')
        "
        class="sr-only"
      >
        {{ title }}
      </h1>
    </template>

    <template #drawer-mini-navigation>
      <navigation-rail :role="signedInRole" />
    </template>

    <template #drawer>
      <q-scroll-area class="fit">
        <div>
          <role-switch
            v-if="user"
            :roles="user.roles"
            :model-value="activeRole"
            @update:model-value="setActiveRole"
          />
          <q-list>
            <template v-for="entry in railGroups" :key="entry.group">
              <q-item-label header class="text-overline">
                {{ entry.group }}
              </q-item-label>
              <q-item
                v-for="destination in entry.destinations"
                :key="destination.to"
                clickable
                :to="destination.to"
                :active="route.path.startsWith(destination.to)"
                active-class="text-primary"
              >
                <q-item-section avatar>
                  <q-icon :name="destination.icon" />
                </q-item-section>
                <q-item-section>
                  <q-item-label>{{ labelOf(destination) }}</q-item-label>
                </q-item-section>
                <q-item-section v-if="badgeFor(destination.to)" side>
                  <q-badge color="red">{{ badgeFor(destination.to) }}</q-badge>
                </q-item-section>
              </q-item>
            </template>
          </q-list>
        </div>
      </q-scroll-area>
      <q-list
        v-if="!configuration.HIDE_BRANDING"
        class="items-end justify-end self-end"
      >
        <q-item>
          <q-item-section avatar>
            <petboarding-icon size="lg" />
          </q-item-section>
          <q-item-section>
            <q-item-label> Petboarding </q-item-label>
            <q-item-label caption> © simsustech </q-item-label>
          </q-item-section>
        </q-item>
      </q-list>
    </template>

    <template #footer>
      <navigation-bar :role="signedInRole" />
    </template>

    <template #fabs="{ showSticky }">
      <router-view name="fabs" :show-sticky="showSticky" />
    </template>
  </md3-layout>
</template>

<script setup lang="ts">
import { ref, onMounted, watch, computed } from 'vue'
import { useQuasar } from 'quasar'
import {
  LoginButton,
  UserMenuButton
} from '@simsustech/quasar-components/authentication'
import { QLanguageSelect } from '@simsustech/quasar-components'
import { Md3Layout } from '@simsustech/quasar-components/md3'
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
import {
  loadLang as loadComponentsFormLang,
  type Locales
} from '@simsustech/quasar-components/form'
import { loadLang as loadModularApiQuasarComponentsCheckoutLang } from '@modular-api/quasar-components/checkout'
import NavigationRail from './NavigationRail.vue'
import NavigationBar from './NavigationBar.vue'
import RoleSwitch from './RoleSwitch.vue'
import {
  groupedDestinations,
  HOME,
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

const labelOf = (destination: Destination) =>
  labelFor(
    lang.value as unknown as Record<string, unknown>,
    destination.labelKey
  )

/** Active role, persisted per account so the rail and the bar re-render for it. */
const roleStorageKey = computed(() => {
  // Keyed per account so two accounts on one browser do not share a role choice.
  const account = user.value as { sub?: string; id?: string } | undefined
  return `activeRole:${account?.sub ?? account?.id ?? 'anonymous'}`
})
const activeRole = ref<Role>('employee')
const storedRole = computed(() => $q.localStorage.getItem(roleStorageKey.value))

const initActiveRole = () => {
  const stored = storedRole.value as Role | null
  const roles = (user.value?.roles ?? []) as Role[]
  const preferred: Role = roles.includes('administrator')
    ? 'administrator'
    : roles.includes('employee')
      ? 'employee'
      : roles.includes('customer')
        ? 'customer'
        : 'employee'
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

const ready = ref(false)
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
  ready.value = true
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
</style>
