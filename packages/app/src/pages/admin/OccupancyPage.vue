<template>
  <!-- The month's occupancy. It was a padded page with a bare toolbar: the date field floated
       above a calendar that appeared out of nowhere, and a failed request left the page blank with
       no way back. The month is the head band's context now, the date is its filter, and the grid
       fills the band once both counters have answered. -->
  <q-page class="q-page--flush">
    <page-header :title="lang.occupancy.title" :context="monthYear">
      <template #filters>
        <q-input
          :model-value="parsedDate"
          filled
          dense
          mask="date"
          :label="lang.occupancy.labels.date"
          :aria-label="lang.occupancy.labels.date"
          :rules="['date']"
          @update:model-value="updateDate"
        >
          <template #append>
            <q-icon name="i-mdi-event" class="cursor-pointer">
              <q-popup-proxy
                cover
                transition-show="scale"
                transition-hide="scale"
              >
                <q-date
                  :model-value="parsedDate"
                  first-day-of-week="1"
                  @update:model-value="updateDate"
                >
                  <div class="row items-center justify-end">
                    <q-btn v-close-popup flat color="primary" label="Close" />
                  </div>
                </q-date>
              </q-popup-proxy>
            </q-icon>
          </template>
        </q-input>
      </template>
    </page-header>

    <page-state
      v-if="failed"
      state="error"
      :error="errorMessage"
      @retry="execute"
    />
    <page-state v-else-if="isLoading" state="loading" :rows="6" />

    <section-band v-else :title="monthYear">
      <template #actions>
        <span class="text-[12px] text-[var(--q-on-surface-variant)]">
          {{ lang.booking.title }} + {{ lang.daycare.title }}
        </span>
      </template>
      <div
        v-if="!ready"
        class="px-3 py-2 text-[13px] text-[var(--q-on-surface-variant)]"
      >
        {{ lang.listPages.noResults }}
      </div>
      <q-calendar-month
        v-else
        ref="calendar"
        :model-value="selectedDate"
        animated
        bordered
        focusable
        hoverable
        no-active-date
        :locale="$q.lang.isoName"
        :weekdays="[1, 2, 3, 4, 5, 6, 0]"
        :day-min-height="60"
        :day-height="0"
      >
        <template #head-day-button="{ scope: { dayLabel, timestamp } }">
          <q-btn
            class="q-mb-sm q-mt-sm"
            size="md"
            outline
            rounded
            :label="dayLabel"
            :to="`/employee/agenda/${timestamp.date}`"
          />
        </template>
        <template #day="{ scope: { timestamp } }">
          <div
            v-if="ready"
            class="column items-center font-mono"
            :class="getClasses(timestamp.date)"
          >
            <div>
              {{ data?.[timestamp.date] || 0 }}
              <q-tooltip>
                {{ lang.booking.title }}
              </q-tooltip>
              +
              {{ daycareOccupancy?.[timestamp.date] || 0 }}
              <q-tooltip>
                {{ lang.daycare.title }}
              </q-tooltip>
            </div>
          </div>
        </template>
      </q-calendar-month>
    </section-band>
  </q-page>
</template>

<script lang="ts">
export default {
  name: 'AdminOccupancyPage'
}
</script>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useQueryCache } from '@pinia/colada'
import { useLang } from '../../lang/index.js'
import PageHeader from '../../components/shell/PageHeader.vue'
import PageState from '../../components/States/PageState.vue'
import SectionBand from '../../components/shell/SectionBand.vue'
import { QCalendarMonth } from '@quasar/quasar-ui-qcalendar/QCalendarMonth'
import { onBeforeRouteUpdate, useRouter } from 'vue-router'
import { useRoute } from 'vue-router'
import { date as dateUtil, useQuasar } from 'quasar'
import { useAdminGetOccupancyQuery } from 'src/queries/admin/occupancy.js'

const MAX_OCCUPANCY = Number(import.meta.env.MAX_OCCUPANCY) || 50

const route = useRoute()
const router = useRouter()
const $q = useQuasar()

const updateDate = (val: string | number | null) => {
  if (typeof val === 'string') {
    router.push({ path: '/admin/occupancy/' + val.replaceAll('/', '-') })
  }
}

const {
  bookingOccupancy: data,
  daycareOccupancy,
  refetch: execute,
  date: selectedDate
} = useAdminGetOccupancyQuery()

// The occupancy composable returns the two counters and one `refetch`, and keeps the two cache
// entries to itself. The page reads them by the keys the query wrote, so the state a sentence has
// to name is the same entry that answered — an entry read under another key is never there.
const queryCache = useQueryCache()
const entries = computed(() => [
  queryCache.get(['adminGetBookingOccupancy', selectedDate.value]),
  queryCache.get(['adminGetDaycareOccupancy', selectedDate.value])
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
const ready = computed(() => Boolean(data.value && daycareOccupancy.value))

if (!Array.isArray(route.params.date)) selectedDate.value = route.params.date

const parsedDate = computed(() => selectedDate.value.replaceAll('-', '/'))
onBeforeRouteUpdate((to) => {
  if (to.params.date && !Array.isArray(to.params.date)) {
    selectedDate.value = to.params.date
  }
})

const lang = useLang()

const monthYear = computed(() => getMonthYear(selectedDate.value))

// A day at its limit is a state, and it keeps the status pair (fill plus the ink that belongs on
// it) rather than a palette step: the four palette tints this page used said nothing about capacity.
const getClasses = (date: string) => {
  const occupancy =
    (data.value?.[date] || 0) + (daycareOccupancy.value?.[date] || 0)
  const percentage = Math.floor((occupancy / MAX_OCCUPANCY) * 100)
  if (percentage > 80) return 'bg-status-rejected text-on-status-rejected'
  return ''
}

const getMonthYear = (date: string) => dateUtil.formatDate(date, 'MMMM YYYY')

onMounted(async () => {
  await execute()
})
</script>
