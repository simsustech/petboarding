<template>
  <!-- The availability card was the last Quasar card in the app: a tinted banner, a section inside
       a section. It is a band now, like every other section — head row with the title and the
       information control, rows below, and the footnote in body size with a link in the theme's
       own colour instead of the browser's blue. -->
  <section
    class="border border-solid border-[var(--q-outline-variant)] rounded-[3px] overflow-hidden"
  >
    <div
      class="flex items-center gap-2 px-3 min-h-[34px] bg-[var(--q-surface-container-low)] border-b border-[var(--q-outline-variant)]"
    >
      <h2 class="min-w-0 truncate">{{ lang.availability.title }}</h2>
      <div class="ml-auto flex items-center gap-1">
        <q-btn
          icon="i-mdi-info"
          flat
          dense
          round
          class="min-h-44px min-w-44px"
          color="primary"
          :aria-label="lang.information.title"
          @click="openDialog"
        />
      </div>
    </div>

    <div class="flex flex-col gap-3 p-3">
      <q-btn-toggle
        v-model="toggle"
        :options="buttonOptions"
        spread
        no-caps
        unelevated
        toggle-color="secondary"
        toggle-text-color="on-secondary"
        text-color="on-surface-variant"
      />

      <div class="flex justify-center">
        <date-picker
          v-model="dateRange"
          :class="['col-12', { 'range-empty': rangeEmpty }]"
          :style="rangeEmpty ? hintStyle : undefined"
          :periods="unavailablePeriods"
          :range="toggle === 'boarding'"
          :options="options"
          first-day-of-week="1"
        />
      </div>

      <p
        class="m-0 text-[var(--q-body-small-size)] leading-[1.5] text-[var(--q-on-surface-variant)]"
      >
        {{ lang.availability.messages.doesNotApplyToApprovedBookings }}
        <router-link class="q-link" to="/account/bookings">{{
          lang.availability.messages.addBooking
        }}</router-link>
      </p>
    </div>
  </section>

  <responsive-dialog
    ref="dialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    display
  >
    <p
      class="m-0 text-[var(--q-body-small-size)] text-[var(--q-on-surface-variant)]"
    >
      {{ lang.availability.messages.doesNotApplyToApprovedBookings }}
    </p>
    <periods-list v-if="periods" :model-value="periods" bordered />
  </responsive-dialog>
</template>

<script lang="ts">
export default {
  name: 'AvailabilityCard'
}
</script>

<script setup lang="ts">
import type { Period } from '@petboarding/api/zod'
import { PERIOD_TYPE } from '@petboarding/tools/constants'
import { watch, computed, ref, toRefs } from 'vue'
import { ResponsiveDialog } from '@simsustech/quasar-components'
import { DatePicker } from '@simsustech/quasar-components/form'
import { useLang } from '../lang/index.js'
import { useConfiguration } from '../configuration.js'
import { date as dateUtil } from 'quasar'

const props = defineProps<{
  periods: Period[]
  allowPastDates?: boolean
}>()

const lang = useLang()
const configuration = useConfiguration()
const { periods, allowPastDates } = toRefs(props)

const toggle = ref<'boarding' | 'daycare'>('boarding')
const buttonOptions = computed(() => [
  {
    label: lang.value.boarding.substring(0, 12),
    value: 'boarding'
  },
  {
    label: lang.value.daycare.title.substring(0, 12),
    value: 'daycare'
  }
])

const dialogRef = ref<typeof ResponsiveDialog>()
const openDialog = () => {
  dialogRef.value?.functions.open()
}

const dateRange = ref({
  from: '',
  to: ''
})

// An empty range makes q-date print two em-dashes; scoped CSS swaps them for one hint.
const rangeEmpty = computed(() => !dateRange.value.from || !dateRange.value.to)
const hintStyle = computed(() => ({
  '--availability-hint': JSON.stringify(lang.value.availability.selectDates)
}))
watch(toggle, (val) => {
  if (val) dateRange.value = { from: '', to: '' }
})
const unavailablePeriods = computed(() => {
  const periodTypes = [PERIOD_TYPE.UNAVAILABLE_FOR_ALL]
  if (toggle.value === 'boarding')
    periodTypes.push(PERIOD_TYPE.UNAVAILABLE_FOR_BOOKINGS)
  else periodTypes.push(PERIOD_TYPE.UNAVAILABLE_FOR_DAYCARE)
  return periods.value
    ?.filter((period) => periodTypes.includes(period.type))
    .map((period) => ({
      startDate: period.startDate,
      endDate: period.endDate,
      type: 'unavailable' as const
    }))
})

const options = (date: string) => {
  if (
    toggle.value === 'daycare' &&
    configuration.value.DAYCARE_DISABLED_WEEKDAYS?.includes(
      Number(dateUtil.formatDate(dateUtil.extractDate(date, 'YYYY/MM/DD'), 'd'))
    )
  ) {
    return false
  }
  return (
    date >
      dateUtil.formatDate(
        dateUtil.subtractFromDate(new Date(), {
          days: allowPastDates?.value ? 14 : 2
        }),
        'YYYY/MM/DD'
      ) &&
    date <
      dateUtil.formatDate(
        dateUtil.addToDate(new Date(), { days: 366 }),
        'YYYY/MM/DD'
      )
  )
}
</script>

<style scoped>
/*
 * An empty range: QDate prints "—" twice, which reads as a broken value. The card hides both
 * placeholders and states what to do instead, in the same slot, so the calendar keeps its
 * geometry (the rule is on the card, not on the two labels).
 */
.range-empty :deep(.q-date__header-title-label),
.range-empty :deep(.q-date__header-subtitle) {
  display: none;
}
.range-empty :deep(.q-date__header)::after {
  content: var(--availability-hint);
  display: block;
  padding: 8px 16px 0;
  font-size: var(--q-body-small-size);
  color: var(--q-on-surface-variant);
}
</style>
