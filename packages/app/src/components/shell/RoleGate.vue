<template>
  <div class="role-gate q-px-md q-py-lg" role="region">
    <h1 class="role-gate__title q-my-none">{{ title }}</h1>
    <div class="role-gate__body q-mt-sm">
      {{ roleName }} · {{ lang.pageState.noAccessTitle }}
    </div>
    <div class="role-gate__hint q-mt-xs">
      {{ lang.pageState.noAccessBody }}
    </div>
    <q-btn
      color="primary"
      no-caps
      outline
      class="q-mt-md min-h-44px"
      :label="lang.pageState.goHere"
      :to="home"
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useLang } from '../../lang/index.js'

interface Props {
  title: string
  role: string
  home: string
}

const props = defineProps<Props>()

const lang = useLang()

const roleName = computed(
  () =>
    (lang.value.account.roles as Record<string, string>)[props.role] ??
    props.role
)
</script>

<style>
.role-gate__title {
  font: var(--q-headline-small, 600 19px/1.22 inherit);
}
.role-gate__body {
  font: var(--q-body-medium, 400 13px/1.5 inherit);
}
.role-gate__hint {
  font: var(--q-body-small, 400 12px/1.45 inherit);
  color: var(--q-on-surface-variant, currentColor);
}
</style>
