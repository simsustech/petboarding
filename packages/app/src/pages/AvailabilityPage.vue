<template>
  <!-- Availability is two facts on one page: the picker that answers "can I book these dates" from
       the periods it fetches, and the opening times a person has to arrive within. The page used to
       be the picker alone in a bare card, and it fetched no opening times at all. -->
  <q-page class="q-page--flush">
    <page-header
      :title="lang.availability.title"
      class="px-6 pt-5 pb-3 border-b border-[var(--q-outline-variant)]"
    />

    <!-- The card renders once the periods arrive; there is no empty state to keep: an unavailable
         period is what greys a day out, and a page with no periods is a page with every day open. -->
    <div class="px-6 pt-4">
      <availability-card
        v-if="periods"
        :periods="periods"
        class="w-full max-w-[34rem]"
      />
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
            <q-item-label caption>
              {{ openingTime.startTime }} - {{ openingTime.endTime }}
            </q-item-label>
          </q-item-section>
        </q-item>
      </q-list>
    </section-band>
  </q-page>
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import AvailabilityCard from '../components/AvailabilityCard.vue'
import PageHeader from '../components/shell/PageHeader.vue'
import SectionBand from '../components/shell/SectionBand.vue'
import { useLang } from '../lang/index.js'
import {
  usePublicGetOpeningTimesQuery,
  usePublicGetPeriodsQuery
} from 'src/queries/public.js'

const lang = useLang()

const { periods, refetch: executePeriods } = usePublicGetPeriodsQuery()
const { openingTimes, refetch: executeOpeningTimes } =
  usePublicGetOpeningTimesQuery()

onMounted(async () => {
  executePeriods()
  await executeOpeningTimes()
})
</script>
