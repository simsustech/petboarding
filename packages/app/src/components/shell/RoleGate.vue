<template>
  <div class="role-gate q-px-md q-py-lg" role="region">
    <h1
      class="role-gate__title q-my-none [font:var(--q-headline-small,600_19px/1.22_inherit)]"
    >
      {{ title }}
    </h1>
    <div
      class="role-gate__body q-mt-sm [font:var(--q-body-medium,400_13px/1.5_inherit)]"
    >
      {{ roleName }} · {{ lang.pageState.noAccessTitle }}
    </div>
    <div
      class="role-gate__hint q-mt-xs [font:var(--q-body-small,400_12px/1.45_inherit)] text-[var(--q-on-surface-variant,currentColor)]"
    >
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
