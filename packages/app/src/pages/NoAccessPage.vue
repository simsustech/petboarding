<template>
  <!-- A gate is a page with one thing to read and one thing to do, so RoleGate is this page's frame:
       it already states the title in Raster's headline voice, the role that is missing and the way
       back. A PageHeader here would be a second h1 over the same sentence, and PageHeader's neighbours
       are out of scope for this change. -->
  <q-page class="q-page--flush">
    <role-gate :title="title" :role="role" home="/" />
  </q-page>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import RoleGate from '../components/shell/RoleGate.vue'
import { useLang } from '../lang/index.js'

const route = useRoute()
const lang = useLang()

const role = computed(() => String(route.query.role ?? 'employee'))
const title = computed(() => {
  const key = route.query.lang
  const entry = key
    ? (lang.value as Record<string, unknown>)[String(key)]
    : undefined
  if (entry && typeof entry === 'object' && 'title' in entry) {
    const value = (entry as { title?: string }).title
    if (value) return value
  }
  return lang.value.pageState.noAccessTitle
})
</script>
