<template>
  <router-view v-slot="{ Component }">
    <Suspense>
      <template #default>
        <component :is="Component" />
      </template>
      <template #fallback>
        <div>Loading...</div>
      </template>
    </Suspense>
  </router-view>
</template>

<script lang="ts">
export default {
  name: 'App'
}
</script>

<script setup lang="ts">
import { onMounted, provide, watch } from 'vue'
import { useConfiguration } from './configuration.js'
import { useMeta } from 'quasar'
import { EventBus } from 'quasar'
import { generateTheme, setThemeColors } from 'unocss-preset-quasar/theme'
import { tokenTones } from './theme-tokens.js'

const bus = new EventBus<{
  'account-open-customer-create-dialog': () => void
  'account-open-customer-update-dialog': () => void
  'account-open-contact-people-create-dialog': () => void
  'account-open-pets-create-dialog': () => void
  'account-open-bookings-create-dialog': () => void
  'account-open-daycare-create-dialog': () => void
  'administrator-open-announcements-create-dialog': () => void
  'administrator-open-periods-create-dialog': () => void
  'administrator-configuration-open-buildings-create-dialog': () => void
  'administrator-configuration-open-kennels-create-dialog': () => void
  'administrator-configuration-open-categories-create-dialog': () => void
  'administrator-configuration-open-opening-times-create-dialog': () => void
  'administrator-configuration-open-services-create-dialog': () => void
  'administrator-configuration-open-daycare-subscriptions-create-dialog': () => void
}>()
provide<EventBus>('bus', bus)

const configuration = useConfiguration()
// `immediate`, and it matters: a watch fires on change, so a deployment that never updates its
// configuration wrote no tones at all — measured, `--q-status-approved` was empty on a live page and
// every `bg-status-*` chip painted nothing while its ink resolved fine. The tones are product
// constants, so they belong on the page from the first render.
const applyTones = (newVal: typeof configuration.value) => {
  // `setThemeColors` writes CSS custom properties, so it needs a document: this setup also runs on the
  // server, where writing one threw `document is not defined` and the page rendered the error stack.
  if (typeof document === 'undefined') return
  const tones = tokenTones()
  setThemeColors({
    ...newVal.THEME_COLORS,
    // ADR 005: the status and alert tones are product constants — a deployment's
    // source colour must not re-hue "approved" — so they merge *over* the
    // configured colours, and they apply even when nothing is configured.
    light: { ...newVal.THEME_COLORS?.light, ...tones.light },
    dark: { ...newVal.THEME_COLORS?.dark, ...tones.dark }
  })
}
onMounted(() => applyTones(configuration.value))
watch(configuration, applyTones)

useMeta(() => {
  return {
    title: configuration.value.TITLE
  }
})
</script>

<style>
[v-cloak] {
  display: none;
}

.bg-light-surface {
  background-color: #ffffff;
}
</style>
