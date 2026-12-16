<template>
  <!-- The front desk hub. It was a padded page around one four-column menu card; a hub says how the
       day looks first, then offers the destinations, and its rows name what they open. -->
  <q-page class="q-page--flush">
    <page-header :title="lang.overview.title" :context="lang.employee">
      <!-- The desk's next thing is the day it is standing in: one action, and the number it opens
           is the number in the band below, so the two cannot disagree. -->
      <template #actions>
        <q-btn
          data-testid="hub-plan"
          outline
          no-caps
          :label="lang.frontDesk.openPlan"
          :to="`/employee/plan/${selectedDate}`"
        />
        <q-btn
          data-testid="hub-primary"
          unelevated
          no-caps
          color="primary"
          :label="lang.frontDesk.openAgenda"
          :to="`/employee/agenda/${selectedDate}`"
        />
      </template>
      <!-- The day's numbers as one sentence, in the voice the day overview already uses. An
           unfetched figure is an em dash, never a 0: a zero nobody counted is a wrong answer. -->
      <template #filters>
        <div
          class="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-[var(--q-on-surface-variant)]"
        >
          <template v-for="(figure, index) in figures" :key="figure.label">
            <span
              v-if="index > 0"
              class="w-px h-3 bg-[var(--q-outline-variant)]"
            />
            <span>
              <b class="font-mono text-[13px] text-[var(--q-on-surface)]">{{
                figure.value ?? '—'
              }}</b>
              {{ figure.label }}
            </span>
          </template>
        </div>
      </template>
    </page-header>

    <!-- A failed request is the page's own fact: the figures above would read as an empty day and
         the rows below as an empty set of destinations. -->
    <page-state
      v-if="failed"
      state="error"
      :error="errorMessage"
      @retry="refetch"
    />
    <page-state v-else-if="isLoading" state="loading" :rows="6" />

    <section-band
      v-else
      :title="lang.frontDesk.title"
      :count="attention.length"
      data-testid="needs-attention"
    >
      <q-list separator>
        <q-item v-if="!attention.length">
          <q-item-section avatar>
            <q-icon name="i-mdi-check-circle-outline" />
          </q-item-section>
          <q-item-section>
            <q-item-label>{{ lang.frontDesk.nothingWaiting }}</q-item-label>
          </q-item-section>
        </q-item>
        <q-item
          v-for="item in attention"
          :key="item.label"
          clickable
          :to="`/employee/agenda/${selectedDate}`"
        >
          <q-item-section>
            <q-item-label>{{ item.label }}</q-item-label>
          </q-item-section>
          <q-item-section side>
            <span class="font-mono text-[12px]">{{ item.count }}</span>
          </q-item-section>
        </q-item>
      </q-list>
    </section-band>

    <section-band v-if="!failed && !isLoading" :title="lang.overview.title">
      <dashboard-employee-menu-list />
    </section-band>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useQueryCache } from '@pinia/colada'
import {
  BOOKING_STATUS,
  DAYCARE_DATE_STATUS
} from '@petboarding/tools/constants'
import DashboardEmployeeMenuList from 'src/components/dashboard/DashboardEmployeeMenuList.vue'
import PageHeader from '../components/shell/PageHeader.vue'
import PageState from '../components/States/PageState.vue'
import SectionBand from '../components/shell/SectionBand.vue'
import { useLang } from '../lang/index.js'
import { useEmployeeGetOverviewQuery } from 'src/queries/employee/overview.js'

const lang = useLang()

const { arrivals, departures, daycareDates, selectedDate, refetch } =
  useEmployeeGetOverviewQuery()

/**
 * The overview composable returns data only, so the page reads its three cache entries for the
 * state a message has to name. The keys and the two status lists mirror `queries/employee/overview.ts`
 * exactly — an entry read under a different key is an entry that is never there.
 */
const queryCache = useQueryCache()
const entries = computed(() => [
  queryCache.get([
    'employeeOverviewBookingArrivals',
    selectedDate.value,
    { statuses: [BOOKING_STATUS.APPROVED, BOOKING_STATUS.AWAITING_DOWNPAYMENT] }
  ]),
  queryCache.get([
    'employeeOverviewBookingDepartures',
    selectedDate.value,
    { statuses: [BOOKING_STATUS.APPROVED, BOOKING_STATUS.AWAITING_DOWNPAYMENT] }
  ]),
  queryCache.get([
    'employeeOverviewDaycareDates',
    { status: DAYCARE_DATE_STATUS.APPROVED }
  ])
])
const failedEntry = computed(() =>
  entries.value.find((entry) => entry?.state.value.status === 'error')
)
const failed = computed(() => Boolean(failedEntry.value))
const errorMessage = computed(() => {
  const error = failedEntry.value?.state.value.error
  return error instanceof Error ? error.message : undefined
})
const isLoading = computed(() =>
  entries.value.some((entry) => entry?.state.value.status === 'pending')
)

/**
 * The day's own work, as rows the desk can act on: the arrival it waits for, the departure it
 * prepares, the daycare it expects. Each row counts what the figures above already state.
 */
const attention = computed(() => {
  const rows = []
  if ((arrivals.value?.length ?? 0) > 0) {
    rows.push({
      label: lang.value.frontDesk.arrivals(arrivals.value!.length),
      count: arrivals.value!.length
    })
  }
  if ((departures.value?.length ?? 0) > 0) {
    rows.push({
      label: lang.value.frontDesk.departures(departures.value!.length),
      count: departures.value!.length
    })
  }
  if ((daycareDates.value?.length ?? 0) > 0) {
    rows.push({
      label: lang.value.frontDesk.daycare(daycareDates.value!.length),
      count: daycareDates.value!.length
    })
  }
  return rows
})

const figures = computed(() => [
  { value: arrivals.value?.length, label: lang.value.booking.arrivals },
  { value: departures.value?.length, label: lang.value.booking.departures },
  { value: daycareDates.value?.length, label: lang.value.daycare.daycare }
])

onMounted(() => {
  // The counts answer "how is today", so they are asked for on arrival rather than on first hover.
  refetch()
})
</script>
