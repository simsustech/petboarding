<template>
  <opening-time-select
    v-bind="$attrs"
    :model-value="modelValue"
    :required="required"
    :label="label"
    :options="openingTimes"
    @update:model-value="(e) => $emit('update:model-value', e)"
  />
</template>

<script lang="ts">
export default {
  name: 'EndDateOpeningTimeSelect'
}
</script>

<script setup lang="ts">
import { toRefs, watch } from 'vue'
import OpeningTimeSelect from './OpeningTimeSelect.vue'
import { OPENING_TIME_TYPE } from '@petboarding/tools/constants'
import { usePublicGetEndDateOpeningTimesQuery } from 'src/queries/public'

export interface Props {
  modelValue?: string | number
  required?: boolean
  label: string
  /** Null while the booking form has no end date yet; the query wants a real date string. */
  date?: string | null
  type?: OPENING_TIME_TYPE
}
const props = defineProps<Props>()

const { date } = toRefs(props)

const { openingTimes, date: openingTimesDate } =
  usePublicGetEndDateOpeningTimesQuery()

watch(date, (newVal) => {
  if (typeof newVal === 'string' && newVal.length > 0) {
    openingTimesDate.value = newVal
  }
})
</script>
