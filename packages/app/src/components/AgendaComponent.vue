<template>
  <!--
    The page is a header and one grid: the title owns the controls (status, date, Day/Week, the
    legend and the last-name switch), then one navigation row, then the calendar. The grid keeps its
    class hooks; only the frame around it and the content inside a day cell changed.
  -->
  <page-header :title="lang.agenda.title">
    <template #actions>
      <!-- PageHeader's own action row does not wrap (it must not, on a desktop), so this wrapper is
           what wraps when five controls cannot share the line with the title. -->
      <div
        class="flex flex-wrap items-center gap-2 max-w-[calc(100vw_-_2.5rem)] sm:max-w-none"
      >
        <slot name="navigation" />
        <date-input
          v-model="selectedDate"
          class="w-[11.75rem] shrink-0"
          dense
          outlined
          hide-bottom-space
          :label="lang.kennellayout.labels.date"
          format="DD-MM-YYYY"
          clearable
          :date="{ noUnset: true, firstDayOfWeek: '1' }"
          :icons="{ event: 'i-mdi-event', clear: 'i-mdi-clear' }"
        />
        <!-- The group's segments are `flex-grow: 1` inside a shrinking action row, which squeezed
             them below their labels and clipped the highlighted segment. `shrink-0` keeps the box
             the size of its labels; dropping `dense` gives each segment the real 10px padding. -->
        <q-btn-toggle
          v-model="view"
          class="shrink-0"
          no-caps
          toggle-color="primary"
          :options="[
            { label: lang.agenda.day, value: 'day' },
            { label: lang.agenda.week, value: 'week' }
          ]"
        />
        <q-btn
          flat
          dense
          no-caps
          icon="i-mdi-information-outline"
          :label="lang.agenda.legend"
          aria-haspopup="menu"
        >
          <q-menu>
            <div class="q-pa-sm column q-gutter-sm">
              <agenda-legend />
              <q-separator />
              <pet-legend />
            </div>
          </q-menu>
        </q-btn>
        <q-toggle
          v-model="showLastNames"
          dense
          :label="lang.customer.fields.lastName"
        />
      </div>
    </template>
  </page-header>

  <div class="flex flex-wrap items-center gap-2 px-6 pt-3">
    <q-btn
      dense
      flat
      round
      class="agenda-nav"
      icon="i-mdi-chevron-left"
      :aria-label="lang.previous"
      @click="onPrev"
    />
    <div
      class="text-[15px] font-500 text-center"
      style="min-width: 13rem"
      data-agenda-range
    >
      {{ rangeLabel }}
    </div>
    <q-btn
      dense
      flat
      round
      class="agenda-nav"
      icon="i-mdi-chevron-right"
      :aria-label="lang.next"
      @click="onNext"
    />
    <q-btn
      dense
      flat
      no-caps
      icon="i-mdi-calendar-today"
      :label="lang.today"
      @click="onToday"
    />
  </div>

  <div
    v-if="view === 'week' && swipeHint"
    class="px-6 pt-1 text-[12px] text-[var(--q-on-surface-variant)]"
  >
    {{ lang.agenda.swipeHint }}
  </div>
  <!-- The week canvas holds seven 120px columns; a phone pans it inside this container rather than
       widening the document — a document wider than the viewport makes the phone's layout viewport
       pan, which drags the fixed header/footer along with the content.
       `col` (flex + max-width: 100%) and `column` (flex-direction) both matter: without
       `column` the grid collapses to its 20rem floor instead of filling the page. -->
  <div class="col column relative min-h-0">
    <div
      class="col column overflow-x-auto overscroll-x-contain agenda-scroll"
      tabindex="0"
    >
      <q-calendar-agenda
        class="col agenda-canvas"
        :class="{ 'agenda-canvas--week': view === 'week' }"
        ref="calendar"
        v-model="date"
        :view="view"
        :weekdays="[1, 2, 3, 4, 5, 6, 0]"
        column-options-id="id"
        column-options-label="label"
        :day-min-height="200"
        :locale="$q.lang.isoName"
        :style="calendarStyle"
        animated
        bordered
        @change="onChange"
      >
        <template #day="{ scope: { timestamp } }">
          <!-- The 48rem measure is the day view's readability rule; in the week it is each column's
             own width, so one wrapper serves both. The q-list is the measure the day-view spec reads. -->
          <div class="q-mx-auto" style="max-width: 48rem; width: 100%">
            <q-list dense class="agenda-day__list">
              <q-item
                v-for="booking in agendaMaps.servicesMap[timestamp.date] || []"
                :key="booking.id"
                dense
              >
                <q-item-section>
                  <q-item-label
                    v-for="service in booking.services"
                    :key="service.id"
                    class="text-[12px]"
                  >
                    {{ service.service?.name }}
                  </q-item-label>
                  <q-item-label
                    class="text-[12px] text-[var(--q-on-surface-variant)] text-[11px]"
                  >
                    {{ booking.pets?.map((pet) => pet.name).join(',') }}
                  </q-item-label>
                  <q-menu context-menu>
                    <q-list>
                      <q-item
                        clickable
                        :to="`/employee/bookings/${booking.id}`"
                      >
                        <q-item-section>
                          <q-item-label>
                            {{ lang.open }}
                          </q-item-label>
                        </q-item-section>
                      </q-item>
                    </q-list>
                  </q-menu>
                </q-item-section>
              </q-item>
            </q-list>

            <!-- The day owns one number per list, so each list opens with its own band head. A zero
               is not a count: it says the column is empty, and the column already says that. -->
            <div
              v-if="getNumberOfBookingPets(timestamp.date) > 0"
              class="agenda-day__head"
            >
              <span
                >{{ lang.booking.title }}
                {{ getNumberOfBookingPets(timestamp.date) }}</span
              >
            </div>
            <div class="agenda-day__rows">
              <agenda-chip
                v-for="booking in agendaMaps.arrivalsMap[timestamp.date] || []"
                :key="`arrival-${booking.id}`"
                :model-value="booking"
                :show-last-name="showLastNames"
                :show-full-last-name="view === 'day'"
                :show-event-icon="view === 'day'"
                type="arrival"
                @open-booking="onOpenBooking"
                @open-pets="onOpenPets"
              >
                <q-tooltip>{{ formatBooking(booking) }}</q-tooltip>
              </agenda-chip>
              <agenda-chip
                v-for="booking in getBookingStays(timestamp.date)"
                :key="`stay-${booking.id}`"
                :model-value="booking"
                :show-last-name="showLastNames"
                :show-full-last-name="view === 'day'"
                :show-event-icon="view === 'day'"
                type="stay"
                @open-booking="onOpenBooking"
                @open-pets="onOpenPets"
              >
                <q-tooltip>{{ formatBooking(booking) }}</q-tooltip>
              </agenda-chip>
              <agenda-chip
                v-for="booking in agendaMaps.departuresMap[timestamp.date] ||
                []"
                :key="`departure-${booking.id}`"
                :model-value="booking"
                :show-last-name="showLastNames"
                :show-full-last-name="view === 'day'"
                :show-event-icon="view === 'day'"
                type="departure"
                @open-booking="onOpenBooking"
                @open-pets="onOpenPets"
              >
                <q-tooltip>{{ formatBooking(booking) }}</q-tooltip>
              </agenda-chip>
            </div>

            <div
              v-if="getNumberOfDaycarePets(timestamp.date) > 0"
              class="agenda-day__head"
            >
              <span
                >{{ lang.daycare.title }}
                {{ getNumberOfDaycarePets(timestamp.date) }}</span
              >
            </div>
            <div class="agenda-day__rows">
              <agenda-chip
                v-for="daycareDate in agendaMaps.daycareMap[timestamp.date] ||
                []"
                :key="`daycare-${daycareDate.id}`"
                :model-value="daycareDate"
                :show-last-name="showLastNames"
                :show-full-last-name="view === 'day'"
                :show-event-icon="view === 'day'"
                type="daycare"
                @open-pets="onOpenPets"
              >
              </agenda-chip>
            </div>
          </div>
        </template>
      </q-calendar-agenda>
    </div>
    <!-- One message for the period, not one per day column: the slot that rendered it lived inside
       the calendar, so a quiet week put the same sentence in all seven columns and a screen reader
       read it seven times. `pointer-events: none` keeps the empty grid pannable underneath. -->
    <div
      v-if="emptyPeriod"
      class="absolute inset-0 flex items-center justify-center text-center q-pa-md pointer-events-none"
    >
      <span>{{
        view === 'day' ? lang.agenda.emptyDay : lang.agenda.empty
      }}</span>
    </div>
  </div>
</template>

<script lang="ts">
export default {
  name: 'AgendaComponent'
}
</script>

<script setup lang="ts">
import { QCalendarAgenda } from '@quasar/quasar-ui-qcalendar/QCalendarAgenda'
import type { QCalendarAgenda as QCalendarAgendaInstance } from '@quasar/quasar-ui-qcalendar'

import AgendaChip from './AgendaChip.vue'
import {
  ref,
  toRefs,
  watch,
  computed,
  onMounted,
  onUnmounted,
  nextTick
} from 'vue'
import { date as dateUtil, useQuasar } from 'quasar'
import type { Booking, DaycareDate, OpeningTime } from '@petboarding/api/zod'
import { useLang } from '../lang/index.js'
import { useRoute, useRouter } from 'vue-router'
import { formatBookingDates } from './booking/BookingItemContent.vue'
import type { Timestamp } from '@quasar/quasar-ui-qcalendar'
import AgendaLegend from './agenda/AgendaLegend.vue'
import PetLegend from './pet/PetLegend.vue'
import PageHeader from './shell/PageHeader.vue'
import { DateInput } from '@simsustech/quasar-components/form'
export interface Props {
  bookings?: Booking[]
  daycareDates?: DaycareDate[]
  openingTimes?: OpeningTime[]
}
const props = defineProps<Props>()
const { bookings, daycareDates } = toRefs(props)
const $q = useQuasar()

const emit = defineEmits<{
  (
    e: 'changeDate',
    {
      start,
      end,
      days
    }: {
      start: string
      end: string
      days: Timestamp[]
    }
  ): void
}>()

const route = useRoute()
const router = useRouter()
const lang = useLang()

const selectedDate = ref(
  !Array.isArray(route.params.date) && route.params.date
    ? route.params.date
    : new Date().toISOString().slice(0, 10)
)
const date = ref(selectedDate.value)
watch(selectedDate, (val) => {
  if (dateUtil.isValid(val)) {
    date.value = val
  }
})
// keep the date picker in step when the calendar itself moves
watch(date, (val) => {
  if (dateUtil.isValid(val) && val !== selectedDate.value) {
    selectedDate.value = val
  }
})

const setDate = (newDate: string) => {
  if (dateUtil.isValid(newDate)) {
    selectedDate.value = newDate
  }
}

const view = ref('week')
// On a phone a week column has to hold one line of the row it renders — the time, the name and the
// badges — which measured 111px of content at 10:00 and a five-character name; 120px is the
// smallest column that does. `cell-width`, which the agenda component accepts as a prop, is not
// honoured in week view (measured: prop 84, rendered columns 56px), so the canvas is stated as a
// min-width on the calendar and `.agenda-scroll` does the panning.
//
// The min-width is a phone rule only: below 600px the canvas cannot fit and its seven columns are
// 120px each, but a tablet's week fits its container (768: 744 == 744), and a min-width that
// applies everywhere made a tablet week 840px wide inside a 728px scroller — an overflow the hint
// then announced and the layout audit measured as `scrollWidth > clientWidth`. The value reaches
// the CSS as a custom property and the style block decides where it applies.
const WEEK_CANVAS_MIN = 7 * 120
const calendarStyle = computed(() => ({
  height: '100%',
  minHeight: '20rem',
  '--agenda-week-min-width': `${WEEK_CANVAS_MIN}px`
}))
const calendar = ref<QCalendarAgendaInstance>()

/**
 * The swipe hint is a statement about geometry, so it is gated on geometry:
 * it shows only while the week canvas is actually wider than its container.
 * A fixed `lt-md` (the previous form) claimed "swipe to see the rest of the
 * week" at 768px, where all seven columns fit (scrollWidth 744 == clientWidth
 * 744, measured 2026-10-06) and at 1440px where the canvas fits too
 * (1336 == 1336). ResizeObserver covers the cases a resize event misses:
 * the view switch and the calendar growing as its data lands.
 *
 * The same measurement feeds the column width, which is what makes the pan real: a fixed
 * `cell-width` puts the head row and the day columns into one scrolling canvas, so the labels
 * travel with the columns they name. A pane-shaped wrapper clipped the columns instead, which is
 * why the copy promised a pan that no element could perform.
 */
const swipeHint = ref(false)
const measureScroll = () => {
  const el = document.querySelector<HTMLElement>('.agenda-scroll')
  if (!el) return
  swipeHint.value = Boolean(el && el.scrollWidth > el.clientWidth + 1)
}
let hintObserver: ResizeObserver | undefined
onMounted(() => {
  measureScroll()
  window.addEventListener('resize', measureScroll)
  const el = document.querySelector<HTMLElement>('.agenda-scroll')
  if (el && typeof ResizeObserver !== 'undefined') {
    hintObserver = new ResizeObserver(() => measureScroll())
    hintObserver.observe(el)
    if (el.firstElementChild) hintObserver.observe(el.firstElementChild)
  }
})
onUnmounted(() => {
  window.removeEventListener('resize', measureScroll)
  hintObserver?.disconnect()
})
// The view switch changes the canvas without changing the container's width, which a resize observer
// cannot see.
watch(view, () => nextTick(measureScroll))

const agendaMaps = computed(() => {
  const servicesMap: Record<string, Booking[]> = {}
  const arrivalsMap: Record<string, Booking[]> = {}
  const departuresMap: Record<string, Booking[]> = {}
  const daycareMap: Record<string, DaycareDate[]> = {}

  const sorted = [...(bookings?.value || [])].sort((b) =>
    b.services?.length ? -1 : 1
  )
  sorted.forEach((booking) => {
    const arrival = booking.startDate
    const departure = booking.endDate

    if (!arrivalsMap[arrival]) arrivalsMap[arrival] = []
    arrivalsMap[arrival].push(booking)

    if (!departuresMap[departure]) departuresMap[departure] = []
    departuresMap[departure].push(booking)

    if (booking.services?.length) {
      if (!servicesMap[departure]) servicesMap[departure] = []
      servicesMap[departure].push(booking)
    }
  })

  daycareDates?.value?.forEach((daycareDate) => {
    const d = daycareDate.date
    if (!daycareMap[d]) daycareMap[d] = []
    daycareMap[d].push(daycareDate)
  })

  return { servicesMap, arrivalsMap, departuresMap, daycareMap }
})

const staysMap = computed(() => {
  const map: Record<string, Booking[]> = {}
  bookings?.value?.forEach((booking) => {
    for (
      let d = new Date(booking.startDate);
      d < new Date(booking.endDate);
      d.setDate(d.getDate() + 1)
    ) {
      const dateStr = d.toISOString().slice(0, 10)
      if (dateStr !== booking.startDate && dateStr !== booking.endDate) {
        if (!map[dateStr]) map[dateStr] = []
        map[dateStr].push(booking)
      }
    }
  })
  return map
})

const getBookingStays = (date: string) => staysMap.value[date] || []

const bookingPetCounts = computed(() => {
  const map: Record<string, number> = {}
  bookings?.value?.forEach((booking) => {
    const start = new Date(booking.startDate)
    const end = new Date(booking.endDate)
    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const dateStr = d.toISOString().slice(0, 10)
      map[dateStr] = (map[dateStr] || 0) + (booking.pets?.length || 0)
    }
  })
  return map
})

const getNumberOfBookingPets = (date: string) =>
  bookingPetCounts.value[date] || 0

const daycarePetCounts = computed(() => {
  const map: Record<string, number> = {}
  daycareDates?.value?.forEach((daycareDate) => {
    map[daycareDate.date] =
      (map[daycareDate.date] || 0) + (daycareDate.pets?.length || 0)
  })
  return map
})

const getNumberOfDaycarePets = (date: string) =>
  daycarePetCounts.value[date] || 0

// The period's emptiness belongs to this surface; the page must not re-derive it.
const emptyPeriod = computed(
  () =>
    bookings?.value !== undefined &&
    daycareDates?.value !== undefined &&
    bookings.value.length === 0 &&
    daycareDates.value.length === 0
)

const formatBooking = (booking: Booking) =>
  formatBookingDates({
    startDate: booking.startDate,
    startTime: booking.startTime!.name,
    endDate: booking.endDate,
    endTime: booking.endTime!.name,
    lang: lang.value,
    locale: $q.lang.isoName
  })

const onOpenBooking: InstanceType<
  typeof AgendaChip
>['$props']['onOpenBooking'] = (id) => router.push(`/employee/bookings/${id}`)

const onOpenPets: InstanceType<typeof AgendaChip>['$props']['onOpenPets'] = (
  petIds
) => router.push(`/employee/pets/${petIds.join('/')}`)

const onChange = (data) => {
  emit('changeDate', {
    date: date.value,
    ...data
  })
}

const parseLocalDate = (value: string) => {
  const [year, month, day] = (value || '').slice(0, 10).split('-').map(Number)
  if (!year || !month || month < 1 || month > 12 || !day || day > 31) {
    return null
  }
  return new Date(year, month - 1, day)
}

const onPrev = () => calendar.value?.prev()
const onNext = () => calendar.value?.next()
const onToday = () => calendar.value?.moveToToday()

const rangeLabel = computed(() => {
  const start = parseLocalDate(date.value)
  if (!start) return ''
  if (view.value === 'day') {
    return dateUtil.formatDate(start, 'dddd D MMMM YYYY')
  }
  // week view: Monday through Sunday
  const offsetToMonday = (start.getDay() + 6) % 7
  const weekStart = new Date(
    start.getFullYear(),
    start.getMonth(),
    start.getDate() - offsetToMonday
  )
  const weekEnd = new Date(
    weekStart.getFullYear(),
    weekStart.getMonth(),
    weekStart.getDate() + 6
  )
  const sameYear = weekStart.getFullYear() === weekEnd.getFullYear()
  return sameYear
    ? `${dateUtil.formatDate(weekStart, 'D MMM')} – ${dateUtil.formatDate(weekEnd, 'D MMM YYYY')}`
    : `${dateUtil.formatDate(weekStart, 'D MMM YYYY')} – ${dateUtil.formatDate(weekEnd, 'D MMM YYYY')}`
})

const showLastNames = ref(false)

defineExpose({
  setDate
})
</script>

<style scoped>
/* The two chevrons are icon-only controls whose glyph was wider than the box the dense round
   variant gives them (content 36 > 28, measured at 1440 and 390). A 44px box is the size that
   holds the icon and is the touch target the control already claims. */
.agenda-nav {
  width: 44px;
  height: 44px;
  min-width: 44px;
  min-height: 44px;
  padding: 0;
}

/* The head and the day columns are one canvas inside `.agenda-scroll`, so they pan together. The
   preset's sticky-head rule also pins the head to the scrollport's left edge, which would leave
   the labels behind while the columns moved: keep the vertical pin, drop the horizontal one. */
.agenda-scroll :deep(.q-calendar-agenda__head.q-calendar__sticky) {
  left: auto;
}

/* The week canvas keeps its seven 120px columns only where the container cannot hold them; from
   600px the columns share the container, which is the tablet-fits rule the layout audit measures.
   The min-width is scoped to the week view: the day view is one column, and applying it there
   rendered an 840px canvas inside a 412px phone (the day-view spec's own measurement). */
:deep(.agenda-canvas) {
  min-width: 0;
}
@media (max-width: 599.98px) {
  :deep(.agenda-canvas--week) {
    min-width: var(--agenda-week-min-width, 0px);
  }
}
</style>
