<template>
  <!-- One line, read across: who the pet is, whose it is, and what an employee has to know about it
       before opening the record. The card below the search is for one pet; this is for finding it. -->
  <q-item
    v-bind="attrs"
    clickable
    dense
    class="min-h-[34px] px-3 border-b border-solid border-[var(--q-outline-variant)] last:border-b-0"
  >
    <div class="flex items-center gap-3 w-full">
      <q-avatar size="20px" :style="avatarStyle" />
      <span class="font-medium truncate">{{ modelValue.name }}</span>
      <span
        class="hidden sm:inline text-[12px] text-on-surface-variant truncate"
      >
        {{ modelValue.breed }} · {{ lang.pet.species[modelValue.species] }}
      </span>
      <span
        class="ml-auto shrink-0 font-mono text-[12px] text-on-surface-variant"
      >
        {{ birthDate }}
      </span>
      <span
        class="hidden sm:block w-28 truncate text-[12px] text-on-surface-variant"
      >
        {{ modelValue.customer?.lastName ?? '' }}
      </span>
      <span
        v-if="alertCount"
        class="text-icon-rejected text-[12px]"
        data-testid="pet-row-alerts"
      >
        <q-icon name="i-mdi-alert" size="14px" />
        {{ alertCount }}
      </span>
    </div>
  </q-item>
</template>

<script setup lang="ts">
import { computed, useAttrs } from 'vue'
import { useLang } from '../../lang/index.js'
import type { Pet } from '@petboarding/api/zod'

export interface Props {
  modelValue: Pet & {
    customer?: { id: number; lastName: string } | null
    alerts?: {
      condition: string
      startDate?: string | null
      endDate?: string | null
    }[]
  }
}
const props = defineProps<Props>()
const attrs = useAttrs()
const lang = useLang()

const birthDate = computed(() => {
  const date = props.modelValue.birthDate
  return date ? new Date(date).toISOString().slice(0, 10) : ''
})

const alertCount = computed(() => props.modelValue.alerts?.length ?? 0)

// The same source-colour the customer avatar uses, so a row and a card of the same pet agree.
const avatarStyle = computed(() => ({
  backgroundColor: props.modelValue.species === 'cat' ? '#4EBDC2' : '#D9822B'
}))
</script>

<script lang="ts">
export default { name: 'PetRow' }
</script>
