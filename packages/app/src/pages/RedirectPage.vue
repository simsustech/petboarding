<template>
  <!-- The OIDC callback lands here while the client exchanges the code. It used to render the raw
       user object as text; a redirect page says nothing, and a status region says that it is
       working. -->
  <div
    v-if="failed"
    role="status"
    aria-live="polite"
    class="interaction-column q-pt-lg"
  >
    <page-state state="error" :error="failed" />
    <div class="row justify-center q-mt-md">
      <q-btn
        color="primary"
        no-caps
        unelevated
        class="min-h-44px"
        :label="lang.pageState.retry"
        to="/"
      />
    </div>
  </div>
  <div v-else role="status" aria-live="polite" class="sr-only">
    {{ lang.redirecting }}
  </div>
</template>

<script lang="ts">
export default {
  name: 'OidcRedirect'
}
</script>
<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { userRouteKey } from '../oauth.js'
import { useOAuthClient } from '../oauth.js'
import { useUser } from '../oauth.js'
import { useLang } from '../lang/index.js'
import PageState from '../components/States/PageState.vue'

const lang = useLang()
const router = useRouter()

/**
 * A rejected exchange used to leave the page saying "redirecting" forever, which is indistinguishable
 * from a slow one. The failure is stated, with the way back, and the live region carries it so a
 * screen reader hears the same thing the page shows.
 */
const failed = ref('')

onMounted(async () => {
  try {
    const oAuthClient = await useOAuthClient()
    if (!oAuthClient.value) {
      failed.value = lang.value.redirectFailed
      return
    }
    await oAuthClient.value.handleCallback()
    await useUser()
    router.push({ name: userRouteKey })
  } catch (e) {
    failed.value =
      e instanceof Error && e.message
        ? `${lang.value.redirectFailed} (${e.message})`
        : lang.value.redirectFailed
  }
})
</script>
