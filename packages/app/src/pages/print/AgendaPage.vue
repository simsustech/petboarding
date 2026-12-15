<template>
  <div class="p-1em print:p-0 inline-block">
    <!-- The screen gets a title and a way back; the sheet below is the day, unchanged. -->
    <h1 class="print:hidden text-[19px] font-600 mb-1">
      {{ lang.agenda.title }} — {{ formatDate(date, { dateStyle: 'medium' }) }}
    </h1>
    <a
      data-print-back
      class="print:hidden inline-block mb-3 text-[12.5px] underline"
      :href="`/employee/agenda/${date}`"
      >{{ lang.pageState.back }}</a
    >

    <div class="row justify-center text-[15px] font-500">
      {{ formatDate(date, { dateStyle: 'medium' }) }}
    </div>

    <div class="grid grid-cols-24 gap-3 mt-2">
      <section
        v-for="time in sortedOpeningTimes"
        :key="time.id"
        class="col-span-24 sm:col-span-12 border border-solid border-black p-2"
      >
        <div class="text-[15px] font-500">
          {{ time.name }}
        </div>
        <q-list v-if="rowsFor(time.id).length">
          <q-item
            v-for="row in rowsFor(time.id)"
            :key="row.key"
            dense
            class="print-list-row"
          >
            <q-item-section>
              <q-item-label> {{ row.customer }} · {{ row.pets }} </q-item-label>
              <q-item-label caption>
                {{ row.status
                }}<template v-if="row.comments"> · {{ row.comments }}</template>
              </q-item-label>
            </q-item-section>
          </q-item>
        </q-list>
        <div v-else class="text-[12.5px]">{{ lang.booking.messages.none }}</div>
      </section>
    </div>

    <!-- The daycare the day holds, counted rather than listed: the desk prints this to walk the
         floor, and a date is one line each. -->
    <div v-if="daycare.length" class="mt-3 text-[13px]">
      {{ lang.daycare.title }}: {{ daycare.length }}
    </div>
  </div>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { formatDate } from '../../tools.js'
import { useEmployeeGetAgendaQuery } from 'src/queries/employee/agenda'
import { usePublicGetOpeningTimesQuery } from 'src/queries/public'
import { useLang } from '../../lang/index.js'

/**
 * The agenda's own sheet: a day's arrivals and departures by opening time, for the desk to carry to
 * the floor. It reads the same queries the screen reads, so the paper and the screen cannot disagree.
 */
const lang = useLang()
const route = useRoute()
const date = String(route.params.date ?? '').slice(0, 10)

const { openingTimes } = usePublicGetOpeningTimesQuery()
const { bookings, daycareDates, startDate, endDate, status } =
  useEmployeeGetAgendaQuery()

// The day the URL names, in the window the agenda query covers.
startDate.value = date
endDate.value = date
status.value = undefined

const sortedOpeningTimes = computed(() =>
  [...(openingTimes.value ?? [])].sort((a, b) => a.id - b.id)
)
const rows = computed(() => bookings.value ?? [])
const daycare = computed(() => daycareDates.value ?? [])

const rowsFor = (openingTimeId: number) =>
  rows.value
    .filter((booking) =>
      [booking.startTimeId, booking.endTimeId].includes(openingTimeId)
    )
    .map((booking) => ({
      key: booking.id,
      customer: [booking.customer?.firstName, booking.customer?.lastName]
        .filter(Boolean)
        .join(' '),
      pets: (booking.pets ?? [])
        .map((pet) => pet.name)
        .filter(Boolean)
        .join(', '),
      status: booking.status?.status
        ? lang.value.booking.status[booking.status.status]
        : lang.value.booking.messages.none
    }))
</script>
