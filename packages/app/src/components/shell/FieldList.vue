<template>
  <!-- A record is label and value on one line, not two: twenty lines for ten fields is what a stacked
       `q-item` per field costs. Two field pairs per line while there is room, one below sm, where the
       label keeps its value on the same line instead of sitting above it. -->
  <dl
    class="grid gap-x-4 gap-y-1 text-[13px]"
    :class="
      wide
        ? 'grid-cols-[6.5rem_minmax(0,1fr)] sm:grid-cols-[7rem_minmax(0,1fr)_7rem_minmax(0,1fr)]'
        : 'grid-cols-[6.5rem_minmax(0,1fr)]'
    "
  >
    <template v-for="field in shown" :key="field.label">
      <dt
        class="text-[11.5px] uppercase tracking-[0.09em] text-[var(--q-on-surface-variant)]"
      >
        {{ field.label }}
      </dt>
      <dd
        class="min-w-0"
        :class="wrap ? 'break-words' : 'truncate'"
        :title="field.value"
      >
        {{ field.value || '—' }}
      </dd>
    </template>
  </dl>
</template>

<script setup lang="ts">
import { computed } from 'vue'

export interface Field {
  label: string
  value?: string | number | null
}

export interface Props {
  fields: Field[]
  /**
   * Two field pairs per line, for a record that has the width for it. A card inside a grid does not:
   * four columns in 265px gave the values no room at all and the list read as bare labels.
   */
  wide?: boolean
  /** Keep the fields whose value is empty, for a list where a missing value is itself the answer. */
  keepEmpty?: boolean
  /**
   * Wrap a value instead of ellipsizing it. A truncated value is not a value: a customer reading
   * "Febru…" as their pet's birth date learns nothing, and the `title` tooltip is not available
   * on a phone.
   */
  wrap?: boolean
}
const props = defineProps<Props>()

const shown = computed(() =>
  props.keepEmpty
    ? props.fields
    : props.fields.filter(
        (field) =>
          field.value !== undefined &&
          field.value !== null &&
          field.value !== ''
      )
)
</script>
