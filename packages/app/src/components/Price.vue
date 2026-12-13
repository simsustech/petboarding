<template>
  {{ shown }}
</template>

<script lang="ts">
export default {
  name: 'PriceComponent'
}
</script>

<script setup lang="ts">
import { computed, toRefs } from 'vue'
import { useQuasar } from 'quasar'

export interface Props {
  modelValue: number | null | undefined
  currency: 'EUR' | 'USD'
  locale?: string
}
const props = defineProps<Props>()
const $q = useQuasar()
const { locale, currency } = toRefs(props)

const format = (value: number) =>
  Intl.NumberFormat(locale.value || $q.lang.isoName, {
    maximumFractionDigits: 2,
    style: 'currency',
    currency: currency.value
  }).format(value / 100)

/**
 * A price of zero is a price. The old `modelValue ? … : '-'` read 0 as "no value", so a free line
 * and a real total of €0.00 both printed a dash — and `undefined` reachable from a missing
 * `totalIncludingTax` printed `€NaN` (`Intl.NumberFormat` on `undefined / 100`).
 */
const shown = computed(() =>
  props.modelValue === null || props.modelValue === undefined
    ? '-'
    : format(props.modelValue)
)
</script>
