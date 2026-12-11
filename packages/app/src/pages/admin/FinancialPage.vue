<template>
  <!-- The money hub. It was a padded page around a two-item menu, so the destinations did not say
       whether anything was waiting. A hub states where the desk stands before it lists the
       destinations: each row names what it opens and the number that makes the visit worth it. -->
  <q-page class="q-page--flush">
    <page-header :title="lang.financial.title" :context="lang.administrator" />

    <page-state
      v-if="failed"
      state="error"
      :error="errorMessage"
      @retry="retry"
    />
    <page-state v-else-if="isLoading" state="loading" :rows="2" />

    <section-band v-else :title="lang.financial.title">
      <q-list separator>
        <q-item to="/admin/financial/overview">
          <q-item-section avatar>
            <q-icon name="i-mdi-view-dashboard" />
          </q-item-section>
          <q-item-section>
            <q-item-label>{{ lang.overview.title }}</q-item-label>
            <!-- The row's state in words: the period it covers, and nothing unpaid says so. -->
            <q-item-label
              class="text-[12.5px] text-[var(--q-on-surface-variant)]"
            >
              {{
                unpaidBookings?.length
                  ? lang.booking.messages.unpaidBookings(days)
                  : lang.financial.noUnpaidBookings
              }}
            </q-item-label>
          </q-item-section>
          <q-item-section side>
            <span
              class="font-mono text-[12px] text-[var(--q-on-surface-variant)]"
              >{{ unpaidBookings?.length ?? 0 }}</span
            >
          </q-item-section>
        </q-item>
        <q-item to="/admin/financial/bookings">
          <q-item-section avatar>
            <q-icon name="i-mdi-calendar" />
          </q-item-section>
          <q-item-section>
            <q-item-label>{{ lang.booking.title }}</q-item-label>
            <q-item-label
              class="text-[12.5px] text-[var(--q-on-surface-variant)]"
            >
              {{ lang.financial.withInvoices }}
            </q-item-label>
          </q-item-section>
          <q-item-section side>
            <span
              class="font-mono text-[12px] text-[var(--q-on-surface-variant)]"
              >{{ total }}</span
            >
          </q-item-section>
        </q-item>
      </q-list>
    </section-band>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useLang } from '../../lang/index.js'
import PageHeader from '../../components/shell/PageHeader.vue'
import PageState from '../../components/States/PageState.vue'
import SectionBand from '../../components/shell/SectionBand.vue'
import {
  useAdminFinancialGetBookingsQuery,
  useAdminFinancialGetUnpaidBookingsQuery
} from 'src/queries/admin/financial.js'

const lang = useLang()

// The two destinations are the hub's two numbers: what is unpaid, and how many bookings carry an
// invoice. Both are asked for on arrival, because a hub that numbers nothing is a menu.
const {
  bookings: unpaidBookings,
  days,
  isLoading: unpaidLoading,
  error: unpaidError,
  refetch: refetchUnpaid
} = useAdminFinancialGetUnpaidBookingsQuery()

const {
  bookings: invoicedBookings,
  isLoading: invoicedLoading,
  error: invoicedError,
  refetch: refetchInvoiced
} = useAdminFinancialGetBookingsQuery()

const total = computed(() => invoicedBookings.value?.at(0)?.total ?? 0)

const failed = computed(
  () => unpaidError.value !== null || invoicedError.value !== null
)
const errorMessage = computed(() => {
  const error = (unpaidError.value ?? invoicedError.value) as Error | null
  return error?.message ?? undefined
})
const isLoading = computed(() => unpaidLoading.value || invoicedLoading.value)

const retry = async () => {
  await refetchUnpaid()
  await refetchInvoiced()
}

onMounted(async () => {
  await retry()
})
</script>
