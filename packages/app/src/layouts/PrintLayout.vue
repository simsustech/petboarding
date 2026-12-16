<template>
  <!-- Deliberately shell-less: without pinned light tokens it inherits `body--dark`
       and prints dark-on-dark (audit: frontend-audit-dark/print-privacypolicy.png). -->
  <div v-show="ready" class="print-root sheet-tokens">
    <router-view />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch } from 'vue'
import { useQuasar } from 'quasar'
import { useOAuthClient, user, oAuthClient } from '../oauth.js'
import { useRoute, useRouter } from 'vue-router'
import { loadLang } from '../lang/index.js'
import {
  useConfiguration,
  quasarLanguageMap,
  languageImports
} from '../configuration.js'

import {
  loadLang as loadComponentsFormLang,
  type Locales
} from '@simsustech/quasar-components/form'
import { loadLang as loadModularApiQuasarComponentsCheckoutLang } from '@modular-api/quasar-components/checkout'

const router = useRouter()
const route = useRoute()

const $q = useQuasar()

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

  await useOAuthClient()
  await oAuthClient.value?.getUserInfo()

  if (oAuthClient.value?.getAccessToken()) {
    user.value = await oAuthClient.value?.getUser()
    if (!user.value && isAuthenticatedRoute(route.path))
      router.push({ path: '/' })
  } else if (isAuthenticatedRoute(route.path)) {
    router.push({ path: '/' })
  }

  // The print tree is staff-only and this layout is shell-less, so the shell's gate does not see it:
  // a customer who deep-links a sheet arrives here before the router knows who they are. The layout
  // is therefore the gate for its own tree — the same role set the `/print` record declares.
  const roles = (user.value?.roles ?? []) as string[]
  const isStaff =
    roles.includes('employee') ||
    roles.includes('manager') ||
    roles.includes('intern')
  if (user.value && !isStaff) {
    router.replace({
      path: '/no-access',
      query: {
        role: 'employee',
        lang: String(route.meta?.lang ?? ''),
        next: route.path
      }
    })
    return
  }

  ready.value = true
})
</script>
