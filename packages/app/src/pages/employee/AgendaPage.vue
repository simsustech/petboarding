<template>
  <q-page class="q-page--flush column">
    <!-- A request that failed is a page-level fact: the grid below would render as a week with
         nothing booked, so the failure takes the grid's place and offers the retry. -->
    <page-state
      v-if="failed"
      state="error"
      :error="errorMessage"
      @retry="refetch"
    />
    <agenda-component
      v-else
      ref="agendaComponentRef"
      :bookings="bookingsData"
      :daycare-dates="daycareDatesData"
      :opening-times="openingTimesData"
      @change-date="onChangeDate"
    >
      <template #navigation>
        <q-btn
          flat
          dense
          no-caps
          icon="i-mdi-printer"
          data-testid="print-agenda"
          :aria-label="lang.print"
          :label="lang.print"
          :to="`/print/agenda/${agendaDate}`"
        />
        <booking-status-select
          v-model="status"
          dense
          outlined
          hide-bottom-space
          class="w-[9.5rem] shrink-0"
          :options="statusOptions"
        />
      </template>
    </agenda-component>
  </q-page>
</template>

<script lang="ts">
export default {
  name: 'EmployeeAgendaPage'
}
</script>

<script setup lang="ts">
import { BOOKING_STATUS } from '@petboarding/tools/constants'
import { useQueryCache } from '@pinia/colada'
import AgendaComponent from '../../components/AgendaComponent.vue'
import PageState from '../../components/States/PageState.vue'
import { onMounted, ref, computed } from 'vue'
import BookingStatusSelect from '../../components/booking/BookingStatusSelect.vue'
import { onBeforeRouteUpdate } from 'vue-router'
import { useLang } from '../../lang/index.js'
import { useRouter } from 'vue-router'
import { useEmployeeGetAgendaQuery } from 'src/queries/employee/agenda'
import { usePublicGetOpeningTimesQuery } from 'src/queries/public'

const lang = useLang()
const agendaComponentRef = ref<typeof AgendaComponent>()

/** The day the calendar is showing, so the print control opens the sheet for what is on screen. */
const agendaDate = computed(
  () => startDate.value || new Date().toISOString().slice(0, 10)
)
// const route = useRoute()
const router = useRouter()
onBeforeRouteUpdate((to) => {
  if (to.params.date && !Array.isArray(to.params.date)) {
    const parsedDate = to.params.date.replace('/', '-') // Convert to - for agenda
    if (agendaComponentRef.value) agendaComponentRef.value.setDate(parsedDate)
  }
})

const { openingTimes: openingTimesData, refetch: executeOpeningTimes } =
  usePublicGetOpeningTimesQuery()
const {
  bookings: bookingsData,
  daycareDates: daycareDatesData,
  startDate,
  endDate,
  status,
  refetch
} = useEmployeeGetAgendaQuery()

/**
 * The query composable returns the data only, so the page reads its two cache entries: a request
 * that failed must name itself and offer a retry instead of rendering as an empty week. Entries are
 * keyed exactly as the queries in `queries/employee/agenda.ts` key them.
 */
const queryCache = useQueryCache()
const agendaEntry = (name: string) =>
  queryCache.get([
    name,
    startDate.value,
    endDate.value,
    { status: status.value }
  ])
const failedEntry = computed(() =>
  [
    agendaEntry('employeeAgendaBookings'),
    agendaEntry('employeeAgendaDaycareDates')
  ].find((entry) => entry?.state.value.status === 'error')
)
const failed = computed(() => Boolean(failedEntry.value))
const errorMessage = computed(() => {
  const error = failedEntry.value?.state.value.error
  return error instanceof Error ? error.message : undefined
})

// const startDate = ref('')
// const endDate = ref('')
// const { data: openingTimesData, execute: executeOpeningTimes } = useQuery(
//   'public.getOpeningTimes'
// )

// const { data: bookingsData } = useQuery('employee.getBookings', {
//   args: reactive({ from: startDate, until: endDate, status }),
//   reactive: {
//     args: true
//   }
// })

// const { data: daycareDatesData } = useQuery('employee.getDaycareDates', {
//   args: reactive({ from: startDate, until: endDate, status }),
//   reactive: {
//     args: true
//   }
// })
const onChangeDate: InstanceType<
  typeof AgendaComponent
>['$props']['onChangeDate'] = (data) => {
  router.push({ path: `/employee/agenda/${data.date}` })
  startDate.value = data.start
  endDate.value = data.end
}

const statusOptions = ref([
  {
    label: lang.value.booking.status[BOOKING_STATUS.PENDING],
    value: BOOKING_STATUS.PENDING
  },
  {
    label: lang.value.booking.status[BOOKING_STATUS.APPROVED],
    value: BOOKING_STATUS.APPROVED
  },
  {
    label: lang.value.booking.status[BOOKING_STATUS.REJECTED],
    value: BOOKING_STATUS.REJECTED
  },
  {
    label: lang.value.booking.status[BOOKING_STATUS.STANDBY],
    value: BOOKING_STATUS.STANDBY
  },
  {
    label: lang.value.booking.status[BOOKING_STATUS.CANCELED],
    value: BOOKING_STATUS.CANCELED
  }
])

onMounted(async () => {
  await executeOpeningTimes()
})
</script>

<style scoped>
/* PageState's root is a block; here it is a column that owns the page's remaining height, so a
   failed request does not leave a short message on an otherwise empty page. */
.page-state {
  display: flex;
  flex: 1;
  flex-direction: column;
  justify-content: center;
  min-height: 0;
}
</style>
