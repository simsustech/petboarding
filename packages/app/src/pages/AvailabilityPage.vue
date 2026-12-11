<template>
  <!-- Availability is two facts on one page: the picker that answers "can I book these dates" from
       the periods it fetches, and the opening times a person has to arrive within. The page used to
       be the picker alone in a bare card, and it fetched no opening times at all; a failed fetch
       rendered nothing and looked exactly like "every day is open". -->
  <q-page class="q-page--flush">
    <page-header
      :title="lang.availability.title"
      class="px-6 pt-5 pb-3 border-b border-[var(--q-outline-variant)]"
    />

    <page-state
      v-if="failed"
      state="error"
      :error="errorMessage"
      @retry="retry"
    />
    <page-state v-else-if="isLoading" state="loading" :rows="3" />

    <template v-else>
      <div class="px-6 pt-4">
        <!-- The card is a band plus a dialog, so it has two roots and cannot inherit a class;
             the page owns the measure. -->
        <div class="w-full max-w-[34rem]">
          <availability-card v-if="periods" :periods="periods" />
        </div>
      </div>

      <section-band
        v-if="openingTimes?.length"
        :title="lang.openingTimes.title"
        :count="openingTimes.length"
      >
        <q-list separator>
          <q-item v-for="openingTime in openingTimes" :key="openingTime.id">
            <q-item-section>
              <q-item-label>{{ openingTime.name }}</q-item-label>
              <q-item-label
                class="text-[12px] text-[var(--q-on-surface-variant)]"
              >
                {{ openingTime.startTime }} - {{ openingTime.endTime }}
              </q-item-label>
            </q-item-section>
          </q-item>
        </q-list>
      </section-band>
    </template>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import AvailabilityCard from '../components/AvailabilityCard.vue'
import PageHeader from '../components/shell/PageHeader.vue'
import SectionBand from '../components/shell/SectionBand.vue'
import PageState from '../components/States/PageState.vue'
import { useLang } from '../lang/index.js'
import {
  usePublicGetOpeningTimesQuery,
  usePublicGetPeriodsQuery
} from 'src/queries/public.js'

const lang = useLang()

const {
  periods,
  refetch: executePeriods,
  isLoading: periodsLoading,
  error: periodsError
} = usePublicGetPeriodsQuery()
const {
  openingTimes,
  refetch: executeOpeningTimes,
  isLoading: openingTimesLoading,
  error: openingTimesError
} = usePublicGetOpeningTimesQuery()

// Either request failing means the page cannot answer its one question, so it says so once.
const isLoading = computed(
  () => periodsLoading.value || openingTimesLoading.value
)
const failed = computed(
  () => periodsError.value !== null || openingTimesError.value !== null
)
const errorMessage = computed(
  () =>
    (periodsError.value as Error | null)?.message ??
    (openingTimesError.value as Error | null)?.message ??
    undefined
)

const retry = () => {
  executePeriods()
  executeOpeningTimes()
}

onMounted(async () => {
  executePeriods()
  await executeOpeningTimes()
})
</script>
