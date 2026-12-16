<template>
  <!-- Deliberately shell-less: without pinned light tokens it inherits `body--dark`
       and prints dark-on-dark (audit: frontend-audit-dark/print-privacypolicy.png). -->
  <div v-show="ready" class="print-root">
    <router-view />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useQuasar } from 'quasar'
import { useOAuthClient, user, oAuthClient } from '../oauth.js'
import { useRoute, useRouter } from 'vue-router'
import { useLocale } from '../i18n.js'

const router = useRouter()
const route = useRoute()

const $q = useQuasar()

// No language select here (the print shell is chrome-less), but the stored choice and Quasar's own
// strings still come from the same composable.
useLocale($q)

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

  await useOAuthClient()
  await oAuthClient.value?.getUserInfo()

  if (oAuthClient.value?.getAccessToken()) {
    user.value = await oAuthClient.value?.getUser()
    if (!user.value && isAuthenticatedRoute(route.path))
      router.push({ path: '/' })
  } else if (isAuthenticatedRoute(route.path)) {
    router.push({ path: '/' })
  }

  ready.value = true
})
</script>

<style>
.wrapper {
  padding: 16px;
}

/* The dark theme states its tokens on `body.body--dark *`, which outranks a bare
   `.print-root` and put a near-black surface under near-black text on every print
   page in a dark session (measured rgb(25, 28, 28)). Matching the same body class
   puts the pin back above it. */
.print-root,
body.body--dark .print-root {
  color-scheme: light;
  /* Force light tokens below so a dark session still prints black-on-white. The
     surface-container family is pinned too: `.q-card` paints from
     `--q-card-surface` → `--q-surface-container-low`, which stayed dark and put
     a near-black card under near-black text (measured 1.04:1, audit
     2026-10-06, /print/overview in a dark session). */
  --q-surface: #ffffff;
  --q-surface-container-lowest: #ffffff;
  --q-surface-container-low: #ffffff;
  --q-surface-container: #ffffff;
  --q-surface-container-high: #ffffff;
  --q-surface-container-highest: #ffffff;
  --q-background: #ffffff;
  --q-on-surface: #1f1f1f;
  --q-on-surface-variant: #44464f;
  --q-outline-variant: #c3c6cf;
  --q-on-background: #1f1f1f;
  background: var(--q-surface);
  color: var(--q-on-surface);
}
</style>
