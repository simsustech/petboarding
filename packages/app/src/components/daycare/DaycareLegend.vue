<template>
  <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px]">
    <div
      v-for="entry in entries"
      :key="entry.status"
      class="flex items-center gap-2"
    >
      <span
        class="inline-block h-2.5 w-2.5 rounded-[1px]"
        :class="[entry.fill, entry.ink]"
        :data-testid="`daycare-legend-${entry.status}`"
        aria-hidden="true"
      />
      <span>{{ entry.label }}</span>
    </div>
  </div>
</template>

<script lang="ts">
export default {
  name: 'DaycareLegend'
}
</script>

<script setup lang="ts">
import { ref } from 'vue'

import { computed } from 'vue'
import { useLang } from '../../lang/index.js'

const lang = useLang()

// The same five status tokens the calendar cells paint: a legend that used a second palette
// taught the customer two colour languages for one state.
const entries = computed(() =>
  (
    [
      ['approved', 'approved'],
      ['canceled', 'canceled'],
      ['pending', 'pending'],
      ['rejected', 'rejected'],
      ['standby', 'standby']
    ] as const
  ).map(([status, label]) => ({
    status,
    label: lang.value.daycare.status[label],
    fill: `bg-status-${status}`,
    ink: `text-on-${status}`
  }))
)

const variables = ref({
  // header: lang.value.some.nested.prop
})
const functions = ref({
  // submit
})
defineExpose({
  variables,
  functions
})
</script>
