<template>
  <!-- The landing after a federated round-trip: it says which service is connected, in the one h1
       the route has, and offers the way back to the page a person was working from. -->
  <q-page class="q-page--flush">
    <page-header
      :title="service"
      class="px-6 pt-5 pb-3 border-b border-[var(--q-outline-variant)]"
    >
      <template #actions>
        <q-btn
          outline
          no-caps
          data-testid="redirect-back"
          :label="lang.integrations.backToIntegrations"
          :to="{ name: 'integrations' }"
        />
      </template>
    </page-header>
    <!-- The check is a state, not a decoration: a landing that says "connected" in a sentence nobody
         reads is a landing that cannot be skimmed. -->
    <section-band :title="lang.integrations.title">
      <div class="px-3 py-4 flex items-center gap-2 text-[13px]">
        <q-icon name="i-mdi-check-circle" color="green" size="18px" />
        <span data-testid="redirect-service">{{ service }}</span>
      </div>
    </section-band>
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
import PageHeader from '../../components/shell/PageHeader.vue'
import SectionBand from '../../components/shell/SectionBand.vue'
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
