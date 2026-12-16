<template>
  <!-- Three bands, one job each: what the customer's subscription covers, the month they pick days
       in, and every upcoming day as a list. The page had been two cards stacked on the padding, so
       the counts and the empty states had nowhere to live. -->
  <q-page class="q-page--flush">
    <page-header :title="lang.daycare.title">
      <template #actions>
        <q-btn
          outline
          no-caps
          icon="i-mdi-add"
          data-testid="create-daycare"
          :label="lang.account.overview.addDaycare"
          @click="openCreateDialog()"
        />
        <q-btn
          v-if="allowPurchase && !customerDaycareSubscriptions?.length"
          outline
          no-caps
          icon="i-mdi-shopping-cart-outline"
          data-testid="purchase-subscription"
          :label="lang.customerDaycareSubscription.labels.purchaseSubscription"
          @click="
            purchaseCustomerDaycareSubscriptionDialogRef?.functions.open()
          "
        />
      </template>
    </page-header>

    <!-- A failed request is a page-level fact: an empty calendar reads as "you have no dates". -->
    <page-state
      v-if="failed"
      state="error"
      :error="errorMessage"
      @retry="retry"
    />
    <page-state
      v-else-if="pending"
      state="loading"
      :rows="4"
      :line-height="30"
    />

    <template v-else>
      <div class="px-6 pt-4">
        <div class="flex max-w-[72ch] flex-col gap-3">
          <div
            v-if="missingVaccinations"
            class="flex items-start gap-3 px-4 py-3 border border-solid border-[var(--q-outline-variant)] rounded-[3px]"
          >
            <q-icon
              name="i-mdi-warning"
              class="shrink-0 text-[var(--q-icon-standby)]"
              size="20px"
            />
            <span
              class="notice__text [font:var(--q-body-large)] text-[var(--q-on-surface)] min-w-0"
              >{{ lang.information.messages.missingVaccinations }}</span
            >
          </div>
          <div
            v-if="
              daycareSubscriptions.length &&
              !customerDaycareSubscriptions?.length
            "
            class="flex items-start gap-3 px-4 py-3 border border-solid border-[var(--q-outline-variant)] rounded-[3px]"
          >
            <q-icon
              name="i-mdi-warning"
              class="shrink-0 text-[var(--q-icon-standby)]"
              size="20px"
            />
            <span
              class="notice__text [font:var(--q-body-large)] text-[var(--q-on-surface)] min-w-0"
              >{{
                lang.customerDaycareSubscription.messages
                  .daycareSubscriptionRequired
              }}</span
            >
          </div>
        </div>
      </div>

      <!-- Daycare hangs off the pets the customer registered; without them the band says where the
           prerequisite is instead of counting zero. -->
      <section-band v-if="!petsData?.length" :title="lang.daycare.title">
        <div class="px-3 py-6 text-center text-[13px] text-on-surface-variant">
          <router-link class="q-link" to="/account/pets">{{
            lang.daycare.messages.addPets
          }}</router-link>
        </div>
      </section-band>

      <template v-else>
        <!-- Only a shop that sells daycare packs has subscriptions to show; the band would otherwise
             count zero things the customer was never offered. The purchase button is a row of the
             band, not a header action: its label is longer than what a 390 band header leaves for
             the title. -->
        <section-band
          v-if="daycareSubscriptions.length"
          :title="lang.customerDaycareSubscription.title"
          :count="customerDaycareSubscriptions?.length ?? 0"
        >
          <customer-daycare-subscriptions-list
            v-if="customerDaycareSubscriptions?.length"
            :model-value="customerDaycareSubscriptions"
          />
          <div
            v-else
            class="px-3 py-6 text-center text-[13px] text-on-surface-variant"
          >
            {{
              lang.customerDaycareSubscription.messages.noActiveSubscriptions
            }}
          </div>
          <div
            v-if="allowPurchase && customerDaycareSubscriptions?.length"
            class="flex flex-wrap items-center gap-3 px-3 py-3 border-t border-solid border-[var(--q-outline-variant)]"
          >
            <q-btn
              flat
              dense
              no-caps
              icon="i-mdi-shopping-cart"
              :label="
                lang.customerDaycareSubscription.labels.purchaseSubscription
              "
              @click="
                purchaseCustomerDaycareSubscriptionDialogRef?.functions.open()
              "
            />
          </div>
        </section-band>

        <section-band :title="lang.daycare.calendar">
          <!-- One instruction row, always rendered. It deliberately does not read `data`: keying it on
               the fetched window let the row vanish and claim there were no dates while the customer's
               dates sat outside the window the calendar had just asked for. -->
          <div class="px-3 pt-3">
            <div
              class="flex items-start gap-3 px-4 py-3 border border-solid border-[var(--q-outline-variant)] rounded-[3px]"
            >
              <q-icon name="i-mdi-calendar-plus" size="20px" class="shrink-0" />
              <span
                class="notice__text [font:var(--q-body-large)] text-[var(--q-on-surface)] min-w-0"
                >{{ lang.daycare.messages.selectPlusToAdd }}</span
              >
            </div>
          </div>

          <div class="p-3">
            <daycare-legend />
            <daycare-calendar-month
              :events="events"
              :selected-events="selectedEvents"
              :disabled-weekdays="configuration.DAYCARE_DISABLED_WEEKDAYS"
              :focusable="false"
              :hoverable="false"
              @click:event="onClickEvent"
            >
              <template #head-day-button-tooltip>
                {{ lang.daycare.messages.selectDateForDaycare }}
              </template>
            </daycare-calendar-month>
            <div class="row justify-center min-h-36px q-pt-md">
              <q-btn
                v-show="selectedEvents.length"
                :label="lang.daycare.messages.cancelSelected"
                outline
                class="text-[var(--q-icon-canceled)]"
                @click="cancelDaycareDates"
              />
            </div>
          </div>
        </section-band>

        <!-- The grid is the month at a glance; this is every upcoming date, grouped by month by the
             list itself, so the whole plan reads without navigating the calendar. -->
        <section-band
          :title="lang.daycare.labels.upcomingDates"
          :count="data?.length ?? 0"
        >
          <daycare-date-list
            v-if="data?.length"
            :daycare-dates="data"
            @cancel="cancelDaycareDate"
          />
          <div
            v-else
            class="px-3 py-6 text-center text-[13px] text-on-surface-variant"
          >
            {{ lang.daycare.messages.noUpcomingDates }}
          </div>
        </section-band>
      </template>
    </template>
  </q-page>

  <responsive-dialog
    ref="createDialogRef"
    padding
    :display="true"
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="create"
  >
    <template #title>
      <span>{{ lang.daycare.labels.addDaycare }}</span>
    </template>
    <daycare-form
      ref="createDaycareFormRef"
      :pets="petsData"
      :terms-and-conditions-url="termsAndConditionsUrl"
      :customer-daycare-subscriptions="
        paidAndActiveCustomerDaycareSubscriptions
      "
      :use-customer-daycare-subscriptions="!!daycareSubscriptions.length"
      :current-daycare-dates="data"
      :disabled-dates="disabledDates"
      :submitting="submitting"
      @submit="createDaycare"
    ></daycare-form>
  </responsive-dialog>
  <responsive-dialog
    ref="purchaseCustomerDaycareSubscriptionDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    display
  >
    <customer-daycare-subscription-stepper
      :daycare-subscriptions="daycareSubscriptions"
      :purchase-pending="isCreateCustomerDaycareSubscriptionPending"
      @purchase-customer-daycare-subscription="
        onPurchaseCustomerDaycareSubscription
      "
    />
  </responsive-dialog>
</template>

<script lang="ts">
export default {
  name: 'AccountDaycarePage'
}
</script>

<script setup lang="ts">
import { ref, onMounted, computed } from 'vue'
import { ResourcePage, ResponsiveDialog } from '@simsustech/quasar-components'
import DaycareForm from '../../../components/daycare/DaycareForm.vue'
import DaycareCalendarMonth, {
  QCalendarEvent
} from '../../../components/daycare/DaycareCalendarMonth.vue'
import DaycareDateList from '../../../components/daycare/DaycareDateList.vue'
import PageHeader from '../../../components/shell/PageHeader.vue'
import SectionBand from '../../../components/shell/SectionBand.vue'
import PageState from '../../../components/States/PageState.vue'
import { useLang } from '../../../lang/index.js'
import { announce } from '../../../announce.js'
import { useQuasar } from 'quasar'
import DaycareLegend from '../../../components/daycare/DaycareLegend.vue'
import {
  DAYCARE_DATE_COLORS,
  DAYCARE_DATE_ICONS,
  useConfiguration
} from '../../../configuration.js'
import type { CustomerDaycareSubscription } from '@petboarding/api/zod'
import {
  CUSTOMER_DAYCARE_SUBSCRIPTION_STATUS,
  DAYCARE_SUBSCRIPTION_SLACK_MONTHS
} from '@petboarding/tools/constants'
import customerDaycareSubscriptionStepper from '../../../components/daycareSubscription/CustomerDaycareSubscriptionStepper.vue'
import customerDaycareSubscriptionsList from '../../../components/daycareSubscription/CustomerDaycareSubscriptionsList.vue'

import { EventBus } from 'quasar'
import { useAccountGetPetsQuery } from 'src/queries/account/pet.js'
import { useAccountGetDaycareDatesQuery } from 'src/queries/account/daycare.js'
import {
  useAccountCancelDaycareDateMutation,
  useAccountCreateDaycareDatesMutation
} from 'src/mutations/account/daycare.js'
import { useAccountGetCustomerDaycareSubscriptionsQuery } from 'src/queries/account/customerDaycareSubscription.js'
import {
  usePublicGetDaycareSubscriptionsQuery,
  usePublicGetUnavailableDaycareDatesQuery
} from 'src/queries/public.js'
import { useAccountCreateCustomerDaycareSubscriptionMutation } from 'src/mutations/account/customerDaycareSubscription.js'

const $q = useQuasar()

const lang = useLang()
const configuration = useConfiguration()

const {
  pets: petsData,
  refetch: executePets,
  status: petsStatus,
  error: petsError
} = useAccountGetPetsQuery()
const {
  daycareDates: data,
  refetch: execute,
  status: daycareDatesStatus,
  error: daycareDatesError
} = useAccountGetDaycareDatesQuery()

const {
  daycareSubscriptions,
  refetch: executeDaycareSubscriptions,
  status: daycareSubscriptionsStatus,
  error: daycareSubscriptionsError
} = usePublicGetDaycareSubscriptionsQuery()
const {
  customerDaycareSubscriptions,
  refetch: executeCustomerDaycareSubscriptions,
  status: customerDaycareSubscriptionsStatus,
  error: customerDaycareSubscriptionsError
} = useAccountGetCustomerDaycareSubscriptionsQuery()
const {
  unavailableDaycareDates: disabledDates,
  refetch: executeDisabledDates,
  status: disabledDatesStatus,
  error: disabledDatesError
} = usePublicGetUnavailableDaycareDatesQuery()

const { mutateAsync: createDaycareDatesMutation } =
  useAccountCreateDaycareDatesMutation()
const { mutateAsync: cancelDaycareDatesMutation } =
  useAccountCancelDaycareDateMutation()
const {
  mutateAsync: createCustomerDaycareSubscriptionMutation,
  isPending: isCreateCustomerDaycareSubscriptionPending
} = useAccountCreateCustomerDaycareSubscriptionMutation()

/**
 * Five requests fill this page — the pets, the customer's own dates, the packs the shop sells, the
 * customer's packs, and the days the shop is closed — so any of them failing is a page-level fact
 * and the retry runs all five rather than presenting an empty calendar as a plan.
 */
const failedEntry = computed(() =>
  [
    { status: petsStatus.value, error: petsError.value },
    { status: daycareDatesStatus.value, error: daycareDatesError.value },
    {
      status: daycareSubscriptionsStatus.value,
      error: daycareSubscriptionsError.value
    },
    {
      status: customerDaycareSubscriptionsStatus.value,
      error: customerDaycareSubscriptionsError.value
    },
    { status: disabledDatesStatus.value, error: disabledDatesError.value }
  ].find((entry) => entry.status === 'error')
)
const failed = computed(() => Boolean(failedEntry.value))
const pending = computed(
  () =>
    petsStatus.value === 'pending' ||
    daycareDatesStatus.value === 'pending' ||
    daycareSubscriptionsStatus.value === 'pending' ||
    customerDaycareSubscriptionsStatus.value === 'pending' ||
    disabledDatesStatus.value === 'pending'
)
const errorMessage = computed(() => {
  const error = failedEntry.value?.error
  return error instanceof Error ? error.message : undefined
})

const retry = async () => {
  await executePets()
  await executeDaycareSubscriptions()
  await executeCustomerDaycareSubscriptions()
  await executeDisabledDates()
  await execute()
}

const missingVaccinations = computed(() =>
  petsData.value?.some(
    (pet) =>
      pet.hasRequiredVaccinations === false ||
      pet.vaccinations?.every((vaccination) => vaccination.hasExpired)
  )
)
const createDaycareFormRef = ref<typeof DaycareForm>()
const createDialogRef = ref<typeof ResponsiveDialog>()
const submitting = ref(false)

const openCreateDialog: InstanceType<
  typeof ResourcePage
>['$props']['onCreate'] = () => {
  createDialogRef.value?.functions.open()
}

const create: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = async ({ done }) => {
  submitting.value = true
  const afterCreate = (success?: boolean) => {
    submitting.value = false
    done(success)
  }
  createDaycareFormRef.value?.functions.submit({ done: afterCreate })
}

const createDaycare: InstanceType<
  typeof DaycareForm
>['$props']['onSubmit'] = async ({ data: daycareDates, done }) => {
  submitting.value = true
  try {
    await createDaycareDatesMutation(daycareDates)

    // The in-form submit button has no dialog `done` (only the dialog's own
    // submit passes one), so guard the callback and always close the dialog.
    if (done) done()
    createDialogRef.value?.functions.close()

    // 2a: success dialog shows count + pet names
    const petNames =
      petsData.value
        ?.filter((p) => daycareDates[0]?.petIds.includes(p.id))
        .map((p) => p.name)
        .join(', ') ?? ''

    $q.dialog({
      title: lang.value.daycare.messages.datesAdded,
      // One template per locale, and `html: false`: the old message split a
      // sentence across three keys ('2 dates were' + 'for pets' + names) and
      // injected user-controlled pet names into an `html: true` string.
      message: lang.value.daycare.messages.datesAddedSummary(
        daycareDates.length,
        petNames
      )
    })

    await execute()
    await executeCustomerDaycareSubscriptions()
  } catch (e) {
    // 2b: show error without closing dialog
    $q.notify({
      type: 'negative',
      message:
        e instanceof Error
          ? e.message
          : lang.value.errors.invalid_type({
              path: 'daycare',
              expected: 'valid days'
            }),
      timeout: 8000
    })
  } finally {
    submitting.value = false
  }
}

const dateFormatter = (date: Date, locale: string) =>
  new Intl.DateTimeFormat(locale, {
    dateStyle: 'long',
    timeZone: 'UTC'
  }).format(date)

/**
 * One confirmation dialog for both cancel paths: the grid's multi-select and a
 * single row's cancel button in the list. `ids` are daycare-date ids; the dates
 * are read from `events`, which is built from the same fetched set.
 */
const confirmCancel = (ids: number[]) => {
  $q.dialog({
    html: true,
    cancel: true,
    message: `${
      lang.value.daycare.messages.verifyCancelation
    } <br /> <b>${events.value
      ?.filter((ev) => ids.includes(ev.id))
      .map((event) => {
        return dateFormatter(new Date(event.date), $q.lang.isoName)
      })
      .join('<br />')}</b>`
  }).onOk(async () => {
    try {
      await cancelDaycareDatesMutation(ids)

      await execute()
      selectedEvents.value = []
      announce(lang.value.listPages.cancelledDaycare)
      $q.notify({
        type: 'positive',
        message: lang.value.listPages.cancelledDaycare
      })
    } catch (e) {
      $q.notify({
        type: 'negative',
        message: lang.value.listPages.cancelFailed
      })
    }
  })
}

const cancelDaycareDates = () => confirmCancel(selectedEvents.value)
const cancelDaycareDate = (id: number) => confirmCancel([id])

const events = computed(() => {
  if (data?.value) {
    return data.value.map((daycareDate) => ({
      id: daycareDate.id,
      bgcolor: DAYCARE_DATE_COLORS[daycareDate.status],
      title: daycareDate.pets.map((pet) => pet.name).join(', '),
      petNames: daycareDate.pets.map((pet) => pet.name),
      date: daycareDate.date,
      // details: lang.value.daycare.status[daycareDate.status],
      icon: DAYCARE_DATE_ICONS[daycareDate.status]
    }))
  }
  return []
})
const selectedEvents = ref<number[]>([])
const onClickEvent = (event: QCalendarEvent) => {
  if (selectedEvents.value.includes(event.id)) {
    const index = selectedEvents.value.findIndex((id) => id === event.id)
    if (index !== -1) selectedEvents.value.splice(index, 1)
  } else {
    selectedEvents.value.push(event.id)
  }
}

const termsAndConditionsUrl = computed(
  () =>
    configuration.value.TERMS_AND_CONDITIONS_URL || '/print/termsandconditions'
)

/**
 * This page deliberately does not narrow its fetch to the month the calendar
 * shows: `useAccountGetDaycareDatesQuery` loads every upcoming date, so the grid
 * and the list below it read from one set. `DaycareCalendarMonth` still emits
 * `changeDate` for the pages that window their own query (admin, employee).
 */

const onPurchaseCustomerDaycareSubscription = async ({
  data,
  done
}: {
  data: CustomerDaycareSubscription
  done: (success?: boolean) => void
}) => {
  try {
    const result = await createCustomerDaycareSubscriptionMutation(data)

    announce(lang.value.listPages.purchaseStarted)
    $q.notify({
      type: 'positive',
      message: lang.value.listPages.purchaseStarted
    })
    if (result?.checkoutUrl) window.location.href = result.checkoutUrl
    done()
  } catch (e) {
    $q.notify({
      type: 'negative',
      message: lang.value.listPages.saveFailed
    })
  }
}

const purchaseCustomerDaycareSubscriptionDialogRef =
  ref<typeof ResponsiveDialog>()

/**
 * The packs the form may allocate days to. The API accepts a pack that expired
 * within the slack window (that is the point of the slack), so the form must
 * count those too — otherwise it caps the customer below what the server allows.
 */
const slackWindowStart = () => {
  const date = new Date()
  date.setMonth(date.getMonth() - DAYCARE_SUBSCRIPTION_SLACK_MONTHS)
  return date.toISOString().slice(0, 10)
}

const paidAndActiveCustomerDaycareSubscriptions = computed(() => {
  const slackStart = slackWindowStart()
  return customerDaycareSubscriptions.value?.filter(
    (customerDaycareSubscription) =>
      customerDaycareSubscription.status ===
        CUSTOMER_DAYCARE_SUBSCRIPTION_STATUS.PAID &&
      (customerDaycareSubscription.isActive ||
        (customerDaycareSubscription.expirationDate >= slackStart &&
          (customerDaycareSubscription.numberOfDaysRemaining ?? 0) > 0))
  )
})

const allowPurchase = computed(() => {
  const currentSubscriptions =
    customerDaycareSubscriptions.value?.filter(
      (customerDaycareSubscription) =>
        customerDaycareSubscription.status ===
          CUSTOMER_DAYCARE_SUBSCRIPTION_STATUS.PAID &&
        customerDaycareSubscription.expirationDate >=
          new Date().toISOString().slice(0, 10) &&
        (customerDaycareSubscription.numberOfDaysRemaining || 0) >= 5
    ) || []

  return currentSubscriptions.length < 1
})

onMounted(async () => {
  await executePets()
  await executeDaycareSubscriptions()
  await executeCustomerDaycareSubscriptions()
  await executeDisabledDates()
  await execute()
})
</script>
