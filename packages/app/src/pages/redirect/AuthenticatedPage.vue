<template>
  <q-page padding>
    {{ service }} <q-icon name="i-mdi-check" color="green" />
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
