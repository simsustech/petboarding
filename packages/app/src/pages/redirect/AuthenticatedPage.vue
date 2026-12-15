<template>
  <!-- The landing after a federated round-trip: it says which service is connected, in the one h1
       the route has, and offers the way back to the page a person was working from. -->
  <q-page padding>
    <h1 data-testid="redirect-service" class="text-[22px] font-500">
      {{ service }} <q-icon name="i-mdi-check" color="green" />
    </h1>
    <q-btn
      outline
      no-caps
      class="q-mt-md"
      data-testid="redirect-back"
      :label="lang.integrations.backToIntegrations"
      :to="{ name: 'integrations' }"
    />
  </q-page>
</template>

<script lang="ts">
export default {
  name: 'RedirectAuthenticatedPage'
}
</script>
<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { INTEGRATION_NAMES } from '../../configuration.js'
import { useLang } from '../../lang/index.js'

const route = useRoute()
const lang = useLang()

// The last path segment is the integration's key (`slimfact`), a slug nobody reads. The sentence
// names the service the way the integrations page does, and an unknown key names no service.
const service = computed(() => {
  const key = route.path.split('/').at(-1) ?? ''
  return INTEGRATION_NAMES[key] ?? lang.value.integrations.title
})
</script>
