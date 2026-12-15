<template>
  <!-- The unpaid-booking list the money desk works from. It was a padded page around one list
       whose only signal was a header line: a failed request and "nothing unpaid" looked the same,
       and the header alone on the page read as broken. The period is the band's own title now, and
       the zero case says what it means. -->
  <q-page class="q-page--flush">
    <page-header :title="lang.overview.title" :context="lang.financial.title">
      <template #actions>
        <q-select
          v-model="days"
          data-testid="unpaid-period"
          dense
          outlined
          emit-value
          map-options
          :options="periodOptions"
          :label="lang.overview.period"
          :aria-label="lang.overview.period"
          class="min-w-[190px]"
        />
      </template>
    </page-header>

    <page-state
      v-if="failed"
      state="error"
      :error="errorMessage"
      @retry="executeUnpaidBookings"
    />
    <page-state v-else-if="isLoading" state="loading" :rows="5" />

    <section-band
      v-else
      :title="lang.booking.messages.unpaidBookings(days)"
      :count="unpaidBookings?.length"
    >
      <q-list separator>
        <q-item v-if="!unpaidBookings?.length">
          <q-item-section avatar>
            <q-icon name="i-mdi-check-circle-outline" />
          </q-item-section>
          <q-item-section>
            <q-item-label>{{ lang.financial.noUnpaidBookings }}</q-item-label>
          </q-item-section>
        </q-item>
        <booking-item
          v-for="booking in unpaidBookings"
          :key="booking.id"
          :model-value="booking"
          @open-booking="onOpenBooking"
        />
      </q-list>
    </section-band>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useLang } from '../../../lang/index.js'
import { useRouter } from 'vue-router'
import BookingItem, {
  type OpenBookingHandler
} from '../../../components/booking/BookingItem.vue'
import PageHeader from '../../../components/shell/PageHeader.vue'
import PageState from '../../../components/States/PageState.vue'
import SectionBand from '../../../components/shell/SectionBand.vue'
import { useAdminFinancialGetUnpaidBookingsQuery } from 'src/queries/admin/financial.js'

const router = useRouter()

const lang = useLang()

// The period the unpaid list covers. The sentence in the band title states it, so the control and
// the title cannot disagree: both read `days`, and changing the select refetches the list.
const periodOptions = computed(() => [
  { label: lang.value.overview.periodDays(30), value: 30 },
  { label: lang.value.overview.periodDays(90), value: 90 },
  { label: lang.value.overview.periodDays(180), value: 180 },
  { label: lang.value.overview.periodDays(365), value: 365 }
])

const {
  bookings: unpaidBookings,
  refetch: executeUnpaidBookings,
  days,
  isLoading,
  error
} = useAdminFinancialGetUnpaidBookingsQuery()

// A failed request leaves the previous page of bookings in place, so the list cannot say whether
// it is stale or current — the error is the fact the page shows.
const failed = computed(() => error.value !== null)
const errorMessage = computed(
  () => (error.value as Error | null)?.message ?? undefined
)

const onOpenBooking: OpenBookingHandler = ({ id }) =>
  router.push(`/employee/bookings/${id}`)

onMounted(async () => {
  await executeUnpaidBookings()
})
</script>
