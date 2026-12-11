<template>
  <!-- The frame is Raster's: the page owns its head band, sections are bands of rows, and no card
       wraps a list. `q-page--flush` states that the page supplies its own insets. -->
  <q-page class="q-page--flush">
    <page-header
      :title="formattedDate"
      :context="lang.booking.title"
      class="px-6 pt-5 pb-3 border-b border-[var(--q-outline-variant)]"
    >
      <template #actions>
        <!-- The field carries its own label inside the control; a floating label would put a second
             line above the value and make the field taller than the page title it sits beside.
             `.overview-date` gives it the line on a phone only (its intrinsic 376px plus the printer
             pushed the pair past a 390 edge); above that it keeps the intrinsic width, because a
             grown `col` measured 587px at 1440, over the 28rem the print-controls spec caps it at. -->
        <date-input
          ref="dateInputRef"
          class="overview-date"
          data-testid="date-input"
          :model-value="selectedDate"
          hide-bottom-space
          format="DD-MM-YYYY"
          clearable
          :date="{ noUnset: true, firstDayOfWeek: '1' }"
          :icons="{ event: 'i-mdi-event', clear: 'i-mdi-clear' }"
          @update:model-value="setDate"
        />
        <q-btn-dropdown
          icon="i-mdi-printer"
          outline
          no-caps
          :aria-label="lang.print"
        >
          <q-list>
            <q-item clickable @click="printPage">
              <q-item-section>
                <q-item-label>{{ lang.page }}</q-item-label>
              </q-item-section>
            </q-item>
            <q-item
              :to="`/print/bookings/${(arrivalsData || [])
                .map((booking) => booking.id)
                .join('/')}`"
            >
              <q-item-section>
                <q-item-label>{{ lang.booking.title }}</q-item-label>
              </q-item-section>
            </q-item>
            <q-item
              :to="`/print/pets/${(arrivalsData || [])
                .map((booking) => booking.pets.map((pet) => pet.id).join('/'))
                .join('/')}`"
            >
              <q-item-section>
                <q-item-label>{{ lang.pet.title }}</q-item-label>
              </q-item-section>
            </q-item>
          </q-list>
        </q-btn-dropdown>
      </template>

      <!-- the day's numbers as a sentence: read in one glance, not four tiles -->
      <template #filters>
        <div
          class="flex items-center gap-3 text-[12.5px] text-[var(--q-on-surface-variant)]"
        >
          <span>
            <b class="font-mono text-[13px] text-[var(--q-on-surface)]">{{
              (arrivalsData || []).length
            }}</b>
            {{ lang.booking.arrivals.toLowerCase() }}
          </span>
          <span class="pl-3 border-l border-[var(--q-outline-variant)]">
            <b class="font-mono text-[13px] text-[var(--q-on-surface)]">{{
              (departuresData || []).length
            }}</b>
            {{ lang.booking.departures.toLowerCase() }}
          </span>
          <span class="pl-3 border-l border-[var(--q-outline-variant)]">
            <b class="font-mono text-[13px] text-[var(--q-on-surface)]">{{
              (daycareDatesData || []).length
            }}</b>
            {{ lang.daycare.title.toLowerCase() }}
          </span>
        </div>
      </template>
    </page-header>

    <!-- A failed overview is an empty day that looks true: the bands below would render as zero
         arrivals and the whole page as a quiet Saturday. The failure takes the page and offers the
         retry instead. -->
    <page-state
      v-if="failed"
      state="error"
      :error="errorMessage"
      @retry="retryAll"
    />
    <page-state v-else-if="isLoading" state="loading" :rows="6" />
    <page-state
      v-else-if="!rowCount"
      state="empty"
      @clear-filters="clearFilters"
    />

    <div v-else id="print-area" class="pb-6">
      <section v-for="band in bands" :key="band.key" class="px-6 pt-4">
        <!-- A band is a box, not a heading over a list. Its header is the box's own edge: tinted, ruled,
             and the only thing in the page that recurs, so three bands read as three sections instead of
             one flat run of rows. -->
        <div
          class="border border-solid border-[var(--q-outline-variant)] rounded-[3px] overflow-hidden"
        >
          <div
            class="flex items-center gap-2 px-3 min-h-[34px] bg-[var(--q-surface-container-low)] border-b border-[var(--q-outline-variant)]"
          >
            <h2>{{ band.title }}</h2>
            <span
              class="font-mono text-[10.5px] text-[var(--q-on-surface-variant)]"
              >{{ band.count }}</span
            >
          </div>
          <q-list separator>
            <template v-for="group in band.groups" :key="group.id">
              <q-item-label
                header
                class="text-[10px] uppercase tracking-[0.09em]"
              >
                {{ group.name }}
              </q-item-label>
              <booking-item
                v-for="booking in group.rows"
                :key="booking.id"
                :model-value="booking"
                @open-customer="
                  ({ id }) => router.push(`/employee/customers/${id}`)
                "
                @open-booking="
                  ({ id }) => router.push(`/employee/bookings/${id}`)
                "
                @open-pets="
                  ({ ids }) => router.push(`/employee/pets/${ids.join('/')}`)
                "
              />
            </template>
          </q-list>
        </div>
      </section>

      <section class="px-6 pt-4">
        <div
          class="border border-solid border-[var(--q-outline-variant)] rounded-[3px] overflow-hidden"
        >
          <div
            class="flex items-center gap-2 px-3 min-h-[34px] bg-[var(--q-surface-container-low)] border-b border-[var(--q-outline-variant)]"
          >
            <h2>{{ lang.daycare.title }}</h2>
            <span
              class="font-mono text-[10.5px] text-[var(--q-on-surface-variant)]"
              >{{ (daycareDatesData || []).length }}</span
            >
          </div>
          <q-list separator>
            <q-item
              v-for="daycareDate in daycareDatesData"
              :key="daycareDate.id"
            >
              <q-item-section avatar>
                <q-icon
                  v-if="
                    daycareDate.customerDaycareSubscription?.status ===
                    CUSTOMER_DAYCARE_SUBSCRIPTION_STATUS.PAID
                  "
                  name="i-mdi-dollar"
                />
              </q-item-section>
              <q-item-section>
                <q-item-label>{{
                  getPetsFromDaycareDate(daycareDate.pets)
                }}</q-item-label>
                <q-item-label caption>
                  {{ daycareDate.customer.lastName }}
                </q-item-label>
              </q-item-section>
              <q-menu context-menu>
                <q-list dense>
                  <q-item
                    clickable
                    :to="`/employee/pets/${daycareDate.pets
                      .map((pet) => pet.id)
                      .join('/')}`"
                  >
                    <q-item-section>
                      <q-item-label>{{
                        lang.booking.messages.openPets
                      }}</q-item-label>
                    </q-item-section>
                  </q-item>
                </q-list>
              </q-menu>
            </q-item>
          </q-list>
        </div>
      </section>
    </div>
  </q-page>
</template>

<script lang="ts">
export default {
  name: 'EmployeeOverviewPage'
}
</script>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { QInput, date as dateUtil } from 'quasar'
import BookingItem from '../../components/booking/BookingItem.vue'
import PageHeader from '../../components/shell/PageHeader.vue'
import PageState from '../../components/States/PageState.vue'
import type { Pet } from '@petboarding/api/zod'
import { useQueryCache } from '@pinia/colada'
import { CUSTOMER_DAYCARE_SUBSCRIPTION_STATUS } from '@petboarding/tools/constants'
import { useRouter, useRoute, onBeforeRouteUpdate } from 'vue-router'
import { useLang } from '../../lang/index.js'
import { DateInput } from '@simsustech/quasar-components/form'
import { useEmployeeGetOverviewQuery } from 'src/queries/employee/overview.js'
import { usePublicGetOpeningTimesQuery } from 'src/queries/public.js'

const lang = useLang()
const router = useRouter()
const route = useRoute()

onBeforeRouteUpdate((to) => {
  if (to.params.date && !Array.isArray(to.params.date)) {
    selectedDate.value = to.params.date
  }
})
const dateInputRef = ref<QInput>()
const dateError = computed(() => dateInputRef.value?.hasError)

const {
  openingTimes: openingTimesData,
  refetch: executeOpeningTimes,
  error: openingTimesError,
  isLoading: openingTimesLoading
} = usePublicGetOpeningTimesQuery()
const {
  arrivals: arrivalsData,
  departures: departuresData,
  daycareDates: daycareDatesData,
  refetch,
  selectedDate
} = useEmployeeGetOverviewQuery()
selectedDate.value = !Array.isArray(route.params.date)
  ? (route.params.date as string)
  : dateUtil.formatDate(new Date(), 'YYYY-MM-DD')

/**
 * The overview composable returns its three data refs and one `refetch`, so the page reads its three
 * cache entries by the keys the query wrote — a prefix match, because the date and status segments
 * are the query's own defaults and copying them here is how the page and the query drift apart.
 */
const queryCache = useQueryCache()
const overviewEntries = computed(() => [
  ...queryCache.getEntries({
    key: ['employeeOverviewBookingArrivals', selectedDate.value]
  }),
  ...queryCache.getEntries({
    key: ['employeeOverviewBookingDepartures', selectedDate.value]
  }),
  ...queryCache.getEntries({ key: ['employeeOverviewDaycareDates'] })
])
const failedEntry = computed(() =>
  overviewEntries.value.find((entry) => entry.state.value.status === 'error')
)
const failed = computed(
  () => Boolean(failedEntry.value) || openingTimesError.value !== null
)
const errorMessage = computed(() => {
  const error = failedEntry.value?.state.value.error ?? openingTimesError.value
  return error instanceof Error ? error.message : undefined
})
const isLoading = computed(
  () =>
    openingTimesLoading.value ||
    overviewEntries.value.some(
      (entry) => entry.state.value.status === 'pending'
    )
)
const rowCount = computed(
  () =>
    (arrivalsData.value?.length ?? 0) +
    (departuresData.value?.length ?? 0) +
    (daycareDatesData.value?.length ?? 0)
)
const retryAll = async () => {
  await Promise.all([refetch(), executeOpeningTimes()])
}
const clearFilters = () => setDate(new Date().toISOString().slice(0, 10))

watch(selectedDate, async () => {
  refetch()
})

const sortedOpeningTimes = computed(() => {
  if (openingTimesData.value) {
    return [...openingTimesData.value].sort((a, b) =>
      a.startTime > b.startTime ? 1 : -1
    )
  }
  return []
})

const formattedDate = computed(() =>
  dateUtil.formatDate(selectedDate.value, 'dddd D MMMM')
)

/**
 * Two bands share one row grammar, grouped by the moment the band is about: an arrival belongs to
 * its start time, a departure to its end time. A moment with no rows is dropped — a group label
 * over an empty list is a section heading for nothing (it rendered four of them on 4 December).
 */
const groupByMoment = (rows: { [key: string]: unknown }[], field: string) =>
  sortedOpeningTimes.value
    .map((moment) => ({
      id: moment.id,
      name: moment.name,
      rows: rows.filter((row) => row[field] === moment.id)
    }))
    .filter((group) => group.rows.length > 0)

const bands = computed(() => {
  const arrivals = arrivalsData.value || []
  const departures = departuresData.value || []
  return [
    {
      key: 'arrivals',
      title: lang.value.booking.arrivals,
      count: arrivals.length,
      groups: groupByMoment(arrivals, 'startTimeId')
    },
    {
      key: 'departures',
      title: lang.value.booking.departures,
      count: departures.length,
      groups: groupByMoment(departures, 'endTimeId')
    }
  ]
})

const getPetsFromDaycareDate = (pets: Pet[]) =>
  pets.map((pet) => pet.name).join(', ')

const setDate = (date: string | null) => {
  if (date)
    router.push({
      path: `/employee/overview/${date.replaceAll('/', '-')}`
    })
}

const printPage = async () => {
  router.push(`/print/overview/${selectedDate.value}`)
}

onMounted(async () => {
  await executeOpeningTimes()
  if (!dateError.value) {
    refetch()
  }
})
</script>

<style scoped>
/* The phone gives the field the line it is given; above 600px it keeps its intrinsic width. */
.overview-date {
  flex: 0 0 auto;
}
@media (max-width: 599.98px) {
  .overview-date {
    flex: 1 1 0%;
    max-width: 100%;
  }
}
</style>
