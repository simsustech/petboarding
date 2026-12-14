<template>
  <!-- The daycare month. It was a padded page whose toolbar, legend, toggles and three action
       buttons floated above a calendar: nothing said which status the month was showing, and a
       failed fetch looked like a month with no dates. The status is the page's context now, and the
       date actions belong to the band they act on. -->
  <q-page class="q-page--flush">
    <page-header :title="lang.daycare.title" :context="statusWord">
      <template #filters>
        <daycare-status-select v-model="status" />
        <q-toggle
          v-model="showLastNames"
          dense
          :label="lang.customer.fields.lastName"
        />
      </template>
    </page-header>

    <page-state
      v-if="failed"
      state="error"
      :error="errorMessage"
      @retry="execute"
    />
    <page-state v-else-if="isLoading" state="loading" :rows="6" />

    <section-band v-else :title="lang.daycare.calendar" :count="data?.length">
      <div class="px-3 pt-3">
        <daycare-legend />
      </div>
      <!-- An empty month is still a calendar: the sentence says why it has no dates, rather than
           hiding the grid the operator came to read. -->
      <div
        v-if="!data?.length"
        class="px-3 py-2 text-[13px] text-[var(--q-on-surface-variant)]"
      >
        {{ lang.listPages.noResults }}
      </div>
      <div class="px-3 pb-3">
        <daycare-calendar-month
          :initial-date="route.params.date ?? null"
          :events="events"
          :selected-events="selectedEventIds"
          @click:event="onClickEvent"
          @change-date="onChangeDate"
          @open-pets="openPets"
        >
          <template #dayFooter="{ timestamp }">
            <div
              v-if="status === DAYCARE_DATE_STATUS.APPROVED"
              class="font-500 text-center"
            >
              {{ numberOfPets[timestamp.date] }}
            </div>
          </template>
        </daycare-calendar-month>
      </div>

      <!-- The selected dates and what can be done with them, on the band they belong to. The
           state of the last attempt is a sentence here, not a console line. -->
      <div
        v-if="selectedEventIds.length"
        class="flex items-center gap-3 px-3 py-3 border-t border-solid border-[var(--q-outline-variant)]"
      >
        <span class="text-[12.5px] text-[var(--q-on-surface-variant)]">
          {{ selectedEventIds.length }}
          {{ lang.daycare.messages.datesSelected }}
        </span>
        <q-btn
          no-caps
          unelevated
          class="min-h-44px"
          :color="DAYCARE_DATE_COLORS.approved"
          :label="lang.daycare.replies.approve"
          @click="approveDaycareDates"
        />
        <q-btn
          no-caps
          outline
          class="min-h-44px"
          :color="DAYCARE_DATE_COLORS.rejected"
          :label="lang.daycare.replies.reject"
          @click="rejectDaycareDates"
        />
        <q-btn
          no-caps
          outline
          class="min-h-44px"
          :color="DAYCARE_DATE_COLORS.standby"
          :label="lang.daycare.replies.standby"
          @click="standbyDaycareDates"
        />
      </div>
      <div
        v-if="actionError"
        class="flex items-center gap-3 px-3 py-2 border-t border-solid border-[var(--q-outline-variant)] text-[12.5px] text-error"
      >
        {{ actionError }}
      </div>
    </section-band>
  </q-page>
</template>

<script lang="ts">
export default {
  name: 'AdminDaycarePage'
}
</script>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useQuasar } from 'quasar'
import { useLang } from '../../lang/index.js'
import DaycareCalendarMonth from '../../components/daycare/DaycareCalendarMonth.vue'
import PageHeader from '../../components/shell/PageHeader.vue'
import PageState from '../../components/States/PageState.vue'
import SectionBand from '../../components/shell/SectionBand.vue'
import { DAYCARE_DATE_COLORS, DAYCARE_DATE_ICONS } from '../../configuration.js'
import DaycareStatusSelect from '../../components/daycare/DaycareStatusSelect.vue'
import type { QCalendarEvent } from '../../components/daycare/DaycareCalendarMonth.vue'
import { useRoute, useRouter } from 'vue-router'
import DaycareLegend from '../../components/daycare/DaycareLegend.vue'
import type { Customer } from '@petboarding/api/zod'
import { DAYCARE_DATE_STATUS } from '@petboarding/tools/constants'

import {
  useAdminGetDaycareDatesByIdQuery,
  useAdminGetDaycareDatesQuery
} from 'src/queries/admin/daycare.js'
import {
  useAdminApproveDaycareDateMutation,
  useAdminRejectDaycareDateMutation,
  useAdminStandbyDaycareDateMutation
} from 'src/mutations/admin/daycare.js'

const router = useRouter()

const onChangeDate: InstanceType<
  typeof DaycareCalendarMonth
>['$props']['onChangeDate'] = (data) => {
  from.value = data.start
  until.value = data.end
}

const {
  daycareDates: data,
  refetch: execute,
  from,
  until,
  daycareDateStatus: status,
  isLoading,
  error
} = useAdminGetDaycareDatesQuery()

// The month keeps the dates it already had when a fetch fails; the failure is what the page says.
const failed = computed(() => error.value !== null)
const errorMessage = computed(
  () => (error.value as Error | null)?.message ?? undefined
)
const statusWord = computed(() => lang.value.daycare.status[status.value])
// The last date-approval/rejection/reserve attempt, in a sentence: it changed nothing visible,
// so a console line was the only record and the operator never saw it.
const actionError = ref<string | undefined>()

const { daycareDates: selectedEventsData, ids: selectedEventIds } =
  useAdminGetDaycareDatesByIdQuery()

const { mutateAsync: approveDaycareDatesMutation } =
  useAdminApproveDaycareDateMutation()
const { mutateAsync: rejectDaycareDatesMutation } =
  useAdminRejectDaycareDateMutation()
const { mutateAsync: standbyDaycareDatesMutation } =
  useAdminStandbyDaycareDateMutation()

const $q = useQuasar()
const route = useRoute()
const lang = useLang()

const showLastNames = ref(false)
const getLastName = (customer: Customer | null) => {
  if (customer?.lastName) {
    const lastName = customer.lastName.substring(0, 8)
    if (customer.lastName.length > 8) return lastName + '...'
    return lastName
  }
}

const events = computed(() =>
  data.value?.map((daycareDate) => ({
    id: daycareDate.id,
    bgcolor: DAYCARE_DATE_COLORS[daycareDate.status],
    title: daycareDate.pets.map((pet) => pet.name).join('<br />'),
    petNames: daycareDate.pets.map((pet) => pet.name),
    lastName: showLastNames.value ? getLastName(daycareDate.customer) : null,
    petIds: daycareDate.pets.map((pet) => pet.id),
    date: daycareDate.date,
    details: daycareDate.customer?.lastName,
    icon: DAYCARE_DATE_ICONS[daycareDate.status]
  }))
)

const selectedEvents = computed(() =>
  selectedEventsData.value?.map((daycareDate) => ({
    id: daycareDate.id,
    bgcolor: DAYCARE_DATE_COLORS[daycareDate.status],
    title: daycareDate.pets.map((pet) => pet.name).join('<br />'),
    petNames: daycareDate.pets.map((pet) => pet.name),
    lastName: showLastNames.value ? getLastName(daycareDate.customer) : null,
    petIds: daycareDate.pets.map((pet) => pet.id),
    date: daycareDate.date,
    details: daycareDate.customer?.lastName,
    icon: DAYCARE_DATE_ICONS[daycareDate.status]
  }))
)

const onClickEvent = (event: QCalendarEvent) => {
  if (selectedEventIds.value.includes(event.id)) {
    const index = selectedEventIds.value.findIndex((id) => id === event.id)
    if (index !== -1) selectedEventIds.value.splice(index, 1)
  } else {
    selectedEventIds.value.push(event.id)
  }
}

// prettier-ignore
const numberOfPets = computed(() => {
  return (
    data.value?.reduce((acc, cur) => {
      acc[cur.date] = acc[cur.date]
        ? acc[cur.date] + cur.pets.length
        : cur.pets.length
      return acc
    }, {} as Record<string, number>) || {}
  )
})

const dateFormatter = (date: Date, locale: string) =>
  new Intl.DateTimeFormat(locale, {
    dateStyle: 'long',
    timeZone: 'UTC'
  }).format(date)

const approveDaycareDates = async () => {
  $q.dialog({
    html: true,
    message: `${
      lang.value.daycare.messages.verifyApproval
    } <br /> <b>${selectedEvents.value
      ?.map((event) => {
        return `${event.title} ${dateFormatter(
          new Date(event.date),
          $q.lang.isoName
        )}`
      })
      .join('<br />')}</b>`
  }).onOk(async () => {
    try {
      actionError.value = undefined
      await approveDaycareDatesMutation({ ids: selectedEventIds.value })
      await execute()
      selectedEventIds.value = []
    } catch (e) {
      actionError.value = (e as Error | null)?.message ?? lang.value.serverError
    }
  })
}

const rejectDaycareDates = async () => {
  $q.dialog({
    html: true,
    message: `${
      lang.value.daycare.messages.verifyRejection
    } <br /> <b>${selectedEvents.value
      ?.map((event) => {
        return `${event.title} ${dateFormatter(
          new Date(event.date),
          $q.lang.isoName
        )}`
      })
      .join('<br />')}</b>`
  }).onOk(async () => {
    try {
      actionError.value = undefined
      await rejectDaycareDatesMutation({ ids: selectedEventIds.value })
      await execute()
      selectedEventIds.value = []
    } catch (e) {
      actionError.value = (e as Error | null)?.message ?? lang.value.serverError
    }
  })
}

const standbyDaycareDates = async () => {
  $q.dialog({
    html: true,
    message: `${
      lang.value.daycare.messages.verifyStandby
    } <br /> <b>${selectedEvents.value
      ?.map((event) => {
        return `${event.title} ${dateFormatter(
          new Date(event.date),
          $q.lang.isoName
        )}`
      })
      .join('<br />')}</b>`
  }).onOk(async () => {
    try {
      actionError.value = undefined
      await standbyDaycareDatesMutation({ ids: selectedEventIds.value })
      await execute()
      selectedEventIds.value = []
    } catch (e) {
      actionError.value = (e as Error | null)?.message ?? lang.value.serverError
    }
  })
}

const openPets: InstanceType<
  typeof DaycareCalendarMonth
>['$props']['onOpenPets'] = ({ ids }) =>
  router.push(`/employee/pets/${ids.join('/')}`)

onMounted(async () => {
  await execute()
})
</script>
