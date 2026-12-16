<template>
  <div class="p-1em print:p-0 inline-block">
    <!-- The screen gets a title and a way back; the sheet is the line below it, unchanged. -->
    <h1 class="print:hidden text-[19px] font-600 mb-1">
      {{ lang.overview.title }} —
      {{ formatDate(selectedDate, { dateStyle: 'medium' }) }}
    </h1>
    <a
      data-print-back
      class="print:hidden inline-block mb-3 text-[12.5px] underline"
      :href="`/employee/overview/${selectedDate}`"
      >{{ lang.pageState.back }}</a
    >
    <div class="row justify-center text-[15px] font-500">
      {{ formatDate(selectedDate, { dateStyle: 'medium' }) }}
    </div>
    <!-- The sheet's own summary: the day in one line before the two columns, so a person holding
         paper knows how much work it is without counting rows. Counts are the same lists the
         columns print, so the line cannot disagree with them. -->
    <div
      data-testid="print-summary"
      class="row justify-center text-[12.5px] mt-1 mb-2"
    >
      {{ summary }}
    </div>
    <div class="grid grid-cols-24 gap-3">
      <section
        class="col-span-24 sm:col-span-12 border border-solid border-black p-2"
      >
        <div class="text-[15px] font-500">
          {{ lang.booking.arrivals }}
        </div>
        <q-list>
          <div v-for="openingTime in sortedOpeningTimes" :key="openingTime.id">
            <q-item-label header>
              {{ openingTime.name }}
            </q-item-label>
            <booking-item
              v-for="booking in (arrivalsData || []).filter(
                (booking) => booking.startTimeId === openingTime.id
              )"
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
            ></booking-item>
          </div>
        </q-list>
      </section>

      <section
        class="col-span-24 sm:col-span-12 border border-solid border-black p-2"
      >
        <div class="text-[15px] font-500">
          {{ lang.booking.departures }}
        </div>
        <q-list>
          <div v-for="openingTime in sortedOpeningTimes" :key="openingTime.id">
            <q-item-label header>
              {{ openingTime.name }}
            </q-item-label>
            <booking-item
              v-for="booking in (departuresData || []).filter(
                (booking) => booking.endTimeId === openingTime.id
              )"
              :key="booking.id"
              :model-value="booking"
              @open-booking="
                ({ id }) => router.push(`/employee/bookings/${id}`)
              "
              @open-pets="
                ({ ids }) => router.push(`/employee/pets/${ids.join('/')}`)
              "
            ></booking-item>
          </div>
        </q-list>
      </section>

      <section
        class="col-span-24 sm:col-span-12 border border-solid border-black p-2"
      >
        <div class="text-[15px] font-500">
          {{ lang.daycare.title }}
        </div>
        <q-list>
          <q-item v-for="daycareDate in daycareDatesData" :key="daycareDate.id">
            <q-item-section avatar>
              <q-icon
                v-if="
                  daycareDate.customerDaycareSubscription?.status ===
                  CUSTOMER_DAYCARE_SUBSCRIPTION_STATUS.PAID
                "
                name="i-mdi-dollar"
                class="text-[var(--q-icon-approved)]"
              />
            </q-item-section>
            <q-item-section>
              <q-item-label>
                {{ getPetsFromDaycareDate(daycareDate.pets) }}
              </q-item-label>
              <q-item-label
                class="text-[12px] text-[var(--q-on-surface-variant)]"
              >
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
      </section>
    </div>
  </div>
</template>

<script lang="ts">
export default {
  name: 'EmployeeOverviewPage'
}
</script>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import BookingItem from '../../components/booking/BookingItem.vue'
import type { Pet } from '@petboarding/api/zod'
import { CUSTOMER_DAYCARE_SUBSCRIPTION_STATUS } from '@petboarding/tools/constants'
import { useRouter, onBeforeRouteUpdate, useRoute } from 'vue-router'
import { useLang } from '../../lang/index.js'
import { formatDate } from '../../tools.js'
import { useEmployeeGetOverviewQuery } from 'src/queries/employee/overview.js'
import { usePublicGetOpeningTimesQuery } from 'src/queries/public.js'
import { date as dateUtil } from 'quasar'
const lang = useLang()
const router = useRouter()
const route = useRoute()

const { openingTimes: openingTimesData, refetch: executeOpeningTimes } =
  usePublicGetOpeningTimesQuery()
const {
  arrivals: arrivalsData,
  departures: departuresData,
  daycareDates: daycareDatesData,
  refetch,
  selectedDate
} = useEmployeeGetOverviewQuery()

onBeforeRouteUpdate((to) => {
  if (to.params.date && !Array.isArray(to.params.date)) {
    selectedDate.value = to.params.date.replaceAll('-', '/')
  }
})
selectedDate.value = !Array.isArray(route.params.date)
  ? (route.params.date as string)
  : dateUtil.formatDate(new Date(), 'YYYY-MM-DD')

const summary = computed(() =>
  [
    lang.value.printSummary.arrivals(arrivalsData.value?.length ?? 0),
    lang.value.printSummary.departures(departuresData.value?.length ?? 0),
    lang.value.printSummary.daycare(daycareDatesData.value?.length ?? 0)
  ].join(' · ')
)

const sortedOpeningTimes = computed(() => {
  if (openingTimesData.value) {
    return [...openingTimesData.value].sort((a, b) =>
      a.startTime > b.startTime ? 1 : -1
    )
  }
  return []
})

const getPetsFromDaycareDate = (pets: Pet[]) =>
  pets.map((pet) => pet.name).join(', ')

onMounted(async () => {
  await executeOpeningTimes()
  await refetch()
})
</script>

<style>
/* `@page` sizes the printed sheet, not an element: no utility styles it and no rule can carry a
   document-level at-rule. The page's own insets (`p-1em print:p-0`) are utilities; this is only the
   paper's margin, which two routes set differently. */
@media print {
  @page {
    size: auto;
    margin: 15mm;
  }
}
</style>
