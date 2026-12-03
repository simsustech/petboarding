<template>
  <q-page class="q-pa-md">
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
