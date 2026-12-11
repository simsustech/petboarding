<template>
  <!-- The OIDC callback lands here while the client exchanges the code. It used to render the raw
       user object as text; a redirect page says nothing, and a status region says that it is
       working. -->
  <div role="status" aria-live="polite" class="sr-only">
    {{ lang.redirecting }}
  </div>
</template>

<script lang="ts">
export default {
  name: 'OidcRedirect'
}
</script>
<script setup lang="ts">
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { userRouteKey } from '../oauth.js'
import { useOAuthClient } from '../oauth.js'
import { useUser } from '../oauth.js'
import { useLang } from '../lang/index.js'

const lang = useLang()
const router = useRouter()

onMounted(async () => {
  const oAuthClient = await useOAuthClient()
  if (oAuthClient.value) {
    await oAuthClient.value.handleCallback()
    await useUser()
    router.push({ name: userRouteKey })
  }
})
</script>
