<template>
  <!-- The back office hub. It was a padded page around one four-column menu card that said nothing
       about today; a hub answers "how is today" before it offers destinations, so the day's four
       numbers sit under the title and the destinations are rows that name what they open. -->
  <q-page class="q-page--flush">
    <page-header
      :title="lang.administration.title"
      :context="lang.administrator"
    >
      <!-- The one thing this hub asks for first is the queue that blocks the business: the number
           is in the label when there is one, so no glance has to compare it with the sentence below. -->
      <template #actions>
        <q-btn
          data-testid="hub-primary"
          unelevated
          no-caps
          color="primary"
          :label="primaryLabel"
          :to="primaryTo"
        />
      </template>
      <!-- The day's numbers as one sentence: read in a single glance, not as four tiles. An
           unfetched figure is an em dash, never a 0 — a zero nobody counted is a wrong answer. -->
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

    <!-- A failed request is the page's own fact: the four figures above would read as an empty
         day, so the failure takes the destinations' place and offers the retry. -->
    <page-state
      v-if="failed"
      state="error"
      :error="errorMessage"
      @retry="retry"
    />
    <page-state v-else-if="isLoading" state="loading" :rows="7" />

    <section-band
      v-else
      :title="lang.needsAttention.title"
      :count="attention.length"
      data-testid="needs-attention"
    >
      <q-list separator>
        <q-item v-if="!attention.length">
          <q-item-section avatar>
            <q-icon name="i-mdi-check-circle-outline" />
          </q-item-section>
          <q-item-section>
            <q-item-label>{{
              lang.needsAttention.nothingWaiting
            }}</q-item-label>
          </q-item-section>
        </q-item>
        <q-item
          v-for="item in attention"
          :key="item.to"
          :to="item.to"
          clickable
        >
          <q-item-section avatar>
            <q-icon :name="item.icon" />
          </q-item-section>
          <q-item-section>
            <q-item-label>{{ item.label }}</q-item-label>
          </q-item-section>
          <q-item-section side>
            <span class="font-mono text-[12px]">{{ item.count }}</span>
          </q-item-section>
        </q-item>
      </q-list>
    </section-band>

    <section-band
      v-if="!failed && !isLoading"
      :title="lang.administration.title"
    >
      <dashboard-admin-menu-list
        :number-of-pending-bookings="pendingBookings"
        :number-of-pending-daycare-dates="pendingDaycare"
      />
    </section-band>
  </q-page>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useQueryCache } from '@pinia/colada'
import DashboardAdminMenuList from '../components/dashboard/DashboardAdminMenuList.vue'
import PageHeader from '../components/shell/PageHeader.vue'
import PageState from '../components/States/PageState.vue'
import SectionBand from '../components/shell/SectionBand.vue'
import { useLang } from '../lang/index.js'
import { useAdminGetBookingsCount } from '../queries/admin/booking.js'
import { useAdminGetDaycareCount } from '../queries/admin/daycare.js'
import { useAdminGetOccupancyQuery } from '../queries/admin/occupancy.js'

const lang = useLang()

const {
  bookingsCount: pendingBookings,
  isLoading: bookingsLoading,
  error: bookingsError,
  refetch: refetchBookings
} = useAdminGetBookingsCount()
const {
  daycareCount: pendingDaycare,
  isLoading: daycareLoading,
  error: daycareError,
  refetch: refetchDaycare
} = useAdminGetDaycareCount()
// Today's occupancy: the pets in a kennel and the pets in daycare, i.e. the two numbers that say
// what the day looks like after the queues are cleared.
const {
  bookingOccupancy,
  daycareOccupancy,
  date: occupancyDate,
  refetch: refetchOccupancy
} = useAdminGetOccupancyQuery()

/**
 * The occupancy composable returns data only, so the page reads its cache entries for the state a
 * message has to name — keyed exactly as `queries/admin/occupancy.ts` keys them.
 */
const queryCache = useQueryCache()
const occupancyEntries = computed(() => [
  queryCache.get(['adminGetBookingOccupancy', occupancyDate.value]),
  queryCache.get(['adminGetDaycareOccupancy', occupancyDate.value])
])
const occupancyFailed = computed(() => {
  const entry = occupancyEntries.value.find(
    (item) => item?.state.value.status === 'error'
  )
  return Boolean(entry)
})
const occupancyError = computed(() => {
  const error = occupancyEntries.value.find(
    (item) => item?.state.value.status === 'error'
  )?.state.value.error
  return error instanceof Error ? error.message : undefined
})
const occupancyLoading = computed(() =>
  occupancyEntries.value.some((item) => item?.state.value.status === 'pending')
)

const occupiedToday = computed(() => {
  if (!bookingOccupancy.value) return undefined
  return bookingOccupancy.value[occupancyDate.value] ?? 0
})
const daycareToday = computed(() => {
  if (!daycareOccupancy.value) return undefined
  return daycareOccupancy.value[occupancyDate.value] ?? 0
})

// The same sentence voice the day overview uses ("13 daycare"): a figure and the word for what it
// counts. The last two are today's occupancy — the pets in a kennel and the pets in daycare.
const figures = computed(() => [
  { value: pendingBookings.value, label: lang.value.context.approvals },
  {
    value: pendingDaycare.value,
    label: lang.value.context.daycareConfirmations
  },
  { value: occupiedToday.value, label: lang.value.pet.title },
  { value: daycareToday.value, label: lang.value.daycare.daycare }
])

/**
 * What waits on the desk today, as rows a reader can act on: an empty list is the honest answer and
 * the band says so in a sentence rather than rendering an empty box.
 */
const attention = computed(() => {
  const rows = []
  if ((pendingBookings.value ?? 0) > 0) {
    rows.push({
      to: '/employee/bookings',
      icon: 'i-mdi-calendar-check',
      label: lang.value.needsAttention.approvals(
        pendingBookings.value as number
      ),
      count: pendingBookings.value
    })
  }
  if ((pendingDaycare.value ?? 0) > 0) {
    rows.push({
      to: '/admin/daycare',
      icon: 'i-mdi-paw',
      label: lang.value.needsAttention.daycare(pendingDaycare.value as number),
      count: pendingDaycare.value
    })
  }
  return rows
})

const primaryTo = computed(() =>
  (pendingBookings.value ?? 0) > 0 ? '/employee/bookings' : '/admin/daycare'
)
const primaryLabel = computed(() =>
  (pendingBookings.value ?? 0) > 0
    ? lang.value.needsAttention.review(pendingBookings.value as number)
    : lang.value.needsAttention.openDaycare
)

const isLoading = computed(
  () => bookingsLoading.value || daycareLoading.value || occupancyLoading.value
)
const failed = computed(
  () =>
    bookingsError.value !== null ||
    daycareError.value !== null ||
    occupancyFailed.value
)
const errorMessage = computed(
  () =>
    (bookingsError.value as Error | null)?.message ??
    (daycareError.value as Error | null)?.message ??
    occupancyError.value
)

const retry = () => {
  refetchBookings()
  refetchDaycare()
  refetchOccupancy()
}
</script>
