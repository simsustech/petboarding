<template>
  <div
    v-if="options.length > 1"
    class="role-switch min-w-0 flex-grow q-px-md q-py-sm"
  >
    <div class="role-switch__label q-mb-xs">
      {{ lang.navigation.activeRole }}
    </div>
    <q-select
      :model-value="modelValue"
      :options="options"
      :aria-label="lang.navigation.switchRole"
      emit-value
      map-options
      dense
      outlined
      @update:model-value="
        (value) => emit('update:modelValue', normalizeRole(value as Role))
      "
    />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useLang } from '../lang/index.js'
import {
  normalizeRole,
  SWITCHABLE_ROLES,
  type Role
} from '../navigation/destinations.js'

interface Props {
  roles?: string[]
  modelValue?: Role
}

const props = defineProps<Props>()
const emit = defineEmits<{ 'update:modelValue': [Role] }>()

const lang = useLang()

const options = computed(() =>
  SWITCHABLE_ROLES.filter((role) => props.roles?.includes(role)).map(
    (role) => ({
      value: role,
      label: (lang.value.account.roles as Record<string, string>)[role] ?? role
    })
  )
)
</script>

<style>
.role-switch__label {
  font: var(--q-label-small, 500 11px/1.4 inherit);
  color: var(--q-on-surface-variant, currentColor);
}
</style>
