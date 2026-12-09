<template>
  <!-- The page owns its frame: a head band that says who this is, then bands of rows. The picker is
       navigation, so it sits on the header line beside the title instead of above the record as a
       full-width field, and its hint line is gone - a placeholder says it once, inside the field. -->
  <q-page class="q-page--flush">
    <page-header
      :title="customerName || lang.customer.title"
      :context="lang.customer.title"
      class="px-6 pt-5 pb-3 border-b border-[var(--q-outline-variant)]"
    >
      <template #actions>
        <customer-select
          v-if="filteredCustomers"
          class="w-72"
          outlined
          dense
          hide-bottom-space
          :model-value="id"
          :label="lang.search"
          :filtered-options="filteredCustomers"
          @update:model-value="setParam"
          @filter="onFilterCustomers"
        >
          <template #prepend><q-icon name="i-mdi-search" /></template>
        </customer-select>
      </template>
    </page-header>

    <div class="pb-6">
      <!-- Nothing selected yet: the page is a search, so it says so instead of rendering an empty
           grid (audit: employee-customers.png). The token flips with the scheme - `text-grey-7`
           measured 3.71:1 on the dark surface. -->
      <div
        v-if="!data"
        class="q-px-6 py-10 text-center text-[12.5px] text-[var(--q-on-surface-variant)]"
      >
        {{ lang.listPages.emptyCustomers }}
      </div>

      <section-band v-if="data" :title="lang.customer.customer">
        <template #actions>
          <q-btn
            flat
            no-caps
            dense
            :label="lang.edit"
            icon="i-mdi-edit"
            data-testid="edit-customer"
            @click="openUpdateDialog"
          />
        </template>
        <customer-card
          :model-value="data"
          use-rating
          use-comments
          @update="openUpdateDialog"
        />
      </section-band>

      <section-band
        v-if="contactPeople"
        :title="lang.contactPerson.title"
        :count="contactPeople.length"
      >
        <q-list separator>
          <contact-person-item
            v-for="contactPerson in contactPeople"
            :key="contactPerson.id"
            :model-value="contactPerson"
          />
        </q-list>
      </section-band>

      <section-band v-if="pets" :title="lang.pet.title" :count="pets.length">
        <template #actions>
          <q-btn
            flat
            no-caps
            dense
            :label="lang.open"
            icon="i-mdi-open-in-new"
            @click="openPets"
          />
        </template>
        <q-list separator>
          <pet-item v-for="pet in pets" :key="pet.id" :model-value="pet" />
        </q-list>
      </section-band>

      <section-band
        v-if="upcomingBookings"
        :title="lang.booking.title"
        :count="upcomingBookings.length"
      >
        <template #actions>
          <q-btn
            flat
            no-caps
            dense
            :label="lang.booking.labels.addBooking"
            icon="i-mdi-add"
            @click="openCreateBookingDialog"
          />
          <q-btn
            flat
            no-caps
            dense
            :label="lang.open"
            icon="i-mdi-open-in-new"
            @click="openBookings"
          />
        </template>
        <q-list separator>
          <booking-item
            v-for="booking in upcomingBookings"
            :key="booking.id"
            show-icon
            :model-value="booking"
          />
          <q-item v-if="!upcomingBookings.length">
            <q-item-section
              class="text-[12.5px] text-[var(--q-on-surface-variant)]"
            >
              {{ lang.listPages.emptyBookings }}
            </q-item-section>
          </q-item>
        </q-list>
        <!-- Earlier bookings stay collapsed: they are history, not today's work. -->
        <q-expansion-item
          v-if="otherBookings?.length"
          class="border-t border-[var(--q-outline-variant)]"
          :label="`${lang.previous} — ${lang.booking.title} ${fromFormatted} – ${todayFormatted}`"
          :caption="`${otherBookings.length}`"
        >
          <q-list separator>
            <booking-item
              v-for="booking in otherBookings"
              :key="booking.id"
              show-icon
              :model-value="booking"
            />
          </q-list>
        </q-expansion-item>
      </section-band>

      <section-band v-if="id" :title="lang.daycare.title">
        <template #actions>
          <q-btn
            flat
            no-caps
            dense
            :label="lang.daycare.labels.addDaycare"
            icon="i-mdi-add"
            @click="openCreateDaycareDialog"
          />
        </template>
        <div class="px-3 py-2">
          <customer-daycare-subscriptions-list
            v-if="customerDaycareSubscriptions"
            :model-value="customerDaycareSubscriptions"
            :opened="true"
            @update="openUpdateDaycareSubscriptionDialog"
          />
        </div>
        <!-- The calendar is a page in its own right (a month grid, its own navigation, its own status
             filter), so it opens in place rather than running the record off the bottom of the screen:
             the band above it is what says "this customer has daycare at all". -->
        <q-expansion-item
          class="border-t border-[var(--q-outline-variant)]"
          :label="lang.daycare.calendar"
          default-closed
        >
          <div class="px-3 pb-3 overflow-x-auto">
            <daycare-calendar-month
              :events="events"
              :disabled-weekdays="configuration.DAYCARE_DISABLED_WEEKDAYS"
              @change-date="onChangeDate"
            >
              <template #navigation>
                <daycare-status-select v-model="daycareDatesStatus" />
              </template>
            </daycare-calendar-month>
          </div>
        </q-expansion-item>
      </section-band>
    </div>
  </q-page>

  <!-- The dialogs this page opens: the record, a booking, a daycare date, a subscription. -->
  <responsive-dialog
    ref="updateDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="update"
  >
    <customer-form
      ref="updateCustomerFormRef"
      :categories="categories"
      use-comments
      use-food
      use-rating
      use-category
      @submit="updateCustomer"
    ></customer-form>
  </responsive-dialog>

  <responsive-dialog
    ref="createBookingDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="submitBooking"
  >
    <booking-form
      ref="createBookingFormRef"
      :pets="pets"
      :services="services"
      allow-hidden-services
      ignore-terms-and-conditions
      hide-approved-after-down-payment
      allow-past-dates
      @submit="createBooking"
    ></booking-form>
  </responsive-dialog>

  <responsive-dialog
    ref="createDaycareDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="submitDaycare"
  >
    <daycare-form
      ref="createDaycareFormRef"
      :pets="pets"
      ignore-terms-and-conditions
      allow-past-dates
      @submit="createDaycare"
    ></daycare-form>
  </responsive-dialog>

  <responsive-dialog
    ref="updateDaycareSubscriptionDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="submitUpdateDaycareSubscription"
  >
    <customer-daycare-subscription-form
      ref="updateDaycareSubscriptionFormRef"
      @submit="updateDaycareSubscription"
    ></customer-daycare-subscription-form>
  </responsive-dialog>
</template>
<script setup lang="ts">
import { ref, onMounted, nextTick, computed } from 'vue'
import CustomerSelect from '../../components/employee/CustomerSelect.vue'
import PageHeader from '../../components/shell/PageHeader.vue'
import SectionBand from '../../components/shell/SectionBand.vue'
import CustomerCard from '../../components/customer/CustomerCard.vue'
import CustomerForm from '../../components/customer/CustomerForm.vue'
import { ResponsiveDialog } from '@simsustech/quasar-components'
import { date as dateUtil, extend } from 'quasar'
import { onBeforeRouteUpdate, useRoute, useRouter } from 'vue-router'
import BookingItem from '../../components/booking/BookingItem.vue'
import PetItem from '../../components/pet/PetItem.vue'
import ContactPersonItem from '../../components/contactperson/ContactPersonItem.vue'
import { useLang } from '../../lang/index.js'
import DaycareCalendarMonth from '../../components/daycare/DaycareCalendarMonth.vue'
import { BOOKING_STATUS } from '@petboarding/tools/constants'
import { DAYCARE_DATE_COLORS, DAYCARE_DATE_ICONS } from '../../configuration.js'
import DaycareStatusSelect from '../../components/daycare/DaycareStatusSelect.vue'
import BookingForm from '../../components/booking/BookingForm.vue'
import DaycareForm from '../../components/daycare/DaycareForm.vue'
import CustomerDaycareSubscriptionsList from '../../components/daycareSubscription/CustomerDaycareSubscriptionsList.vue'
import { useQuasar } from 'quasar'
import CustomerDaycareSubscriptionForm from '../../components/daycareSubscription/CustomerDaycareSubscriptionForm.vue'
import { useConfiguration } from '../../configuration.js'
import {
  useEmployeeGetCustomerQuery,
  useEmployeeSearchCustomersQuery
} from 'src/queries/employee/customer.js'
import {
  usePublicGetCategories,
  usePublicGetServicesQuery
} from 'src/queries/public.js'
import { useEmployeeCreateBookingMutation } from 'src/mutations/employee/booking.js'
import { useEmployeeCreateDaycareDatesMutation } from 'src/mutations/employee/daycareDate.js'
import { useEmployeeUpdateCustomerMutation } from 'src/mutations/employee/customer.js'
import { useEmployeeUpdateCustomerDaycareSubscriptionMutation } from 'src/mutations/employee/customerDaycareSubscription.js'

const configuration = useConfiguration()
const route = useRoute()
const router = useRouter()
const lang = useLang()
const $q = useQuasar()

// const id = ref(Number(route.params.id))
onBeforeRouteUpdate((to) => {
  if (to.params.id) {
    id.value = Number(to.params.id)
    execute()
  }
})

const setParam = (id: number) => router.push({ params: { id } })

// const { data, execute } = useQuery('employee.getCustomer', {
//   args: reactive({ id }),
//   reactive: {
//     args: true
//   }
// })

const dateFormatter = (date: Date) =>
  new Intl.DateTimeFormat($q.lang.isoName, {
    dateStyle: 'full',
    timeZone: 'UTC'
  }).format(date)

const from = dateUtil.subtractFromDate(new Date(), { years: 2 })

const until = dateUtil.addToDate(new Date(), { years: 1 })

const todayFormatted = computed(() => dateFormatter(new Date()))
const fromFormatted = computed(() => dateFormatter(from))
const untilFormatted = computed(() => dateFormatter(until))

const {
  customer: data,
  contactPeople,
  pets,
  bookings,
  customerDaycareSubscriptions,
  daycareDates,
  daycareDatesFrom,
  daycareDatesUntil,
  daycareDatesStatus,
  customerId: id,
  refetch: execute
} = useEmployeeGetCustomerQuery()

const { services, refetch: executeServices } = usePublicGetServicesQuery()
const { categories, refetch: executeCategories } = usePublicGetCategories()

const { mutateAsync: updateCustomerMutation } =
  useEmployeeUpdateCustomerMutation()

const { mutateAsync: updateDaycareSubscriptionMutation } =
  useEmployeeUpdateCustomerDaycareSubscriptionMutation()
if (route.params.id) id.value = Number(route.params.id)
// const { data: bookings, execute: executeBookings } = useQuery(
//   'employee.getBookings',
//   {
//     args: reactive({
//       from: from.toISOString().slice(0, 10),
//       until: until.toISOString().slice(0, 10),
//       customerId: id
//     }),
//     reactive: {
//       args: true
//     }
//   }
// )

// const { data: pets, execute: executePets } = useQuery(
//   'employee.getPetsByCustomerId',
//   {
//     args: reactive({ customerId: id }),
//     reactive: {
//       args: true
//     }
//   }
// )

// const { data: contactPeople, execute: executeContactPeople } = useQuery(
//   'employee.getContactPeopleByCustomerId',
//   {
//     args: reactive({ customerId: id }),
//     reactive: {
//       args: true
//     }
//   }
// )

// const {
//   data: customerDaycareSubscriptions,
//   execute: executeCustomerDaycareSubscriptions
// } = useQuery('employee.getCustomerDaycareSubscriptions', {
//   args: reactive({
//     from: from.toISOString().slice(0, 10),
//     until: until.toISOString().slice(0, 10),
//     customerId: id,
//     statuses: [
//       CUSTOMER_DAYCARE_SUBSCRIPTION_STATUS.PAID,
//       CUSTOMER_DAYCARE_SUBSCRIPTION_STATUS.OPEN
//     ]
//   }),
//   reactive: {
//     args: true
//   }
// })

// const { data: categories, execute: executeCategories } = useQuery(
//   'public.getCategories',
//   {
//     // immediate: true
//   }
// )

// const { data: services, execute: executeServices } =
//   useQuery('public.getServices')

const customerName = computed(() =>
  data.value
    ? `${data.value.firstName ?? ''} ${data.value.lastName ?? ''}`.trim()
    : ''
)

const upcomingBookings = computed(() =>
  bookings.value
    ?.filter(
      (booking) =>
        (booking.status?.status === BOOKING_STATUS.APPROVED ||
          booking.status?.status === BOOKING_STATUS.PENDING ||
          booking.status?.status === BOOKING_STATUS.AWAITING_DOWNPAYMENT) &&
        booking.endDate >= new Date().toISOString().slice(0, 10)
    )
    .sort((a, b) => (a.startDate > b.startDate ? -1 : 1))
)
const otherBookings = computed(() =>
  bookings.value
    ?.filter(
      (booking) =>
        !upcomingBookings.value
          ?.map((upcomingBooking) => upcomingBooking.id)
          .includes(booking.id)
    )
    .sort((a, b) => (a.startDate > b.startDate ? -1 : 1))
)

// const daycareDatesFrom = ref('')
// const daycareDatesUntil = ref('')
// const daycareDatesStatus = ref(DAYCARE_DATE_STATUS.APPROVED)
const onChangeDate: InstanceType<
  typeof DaycareCalendarMonth
>['$props']['onChangeDate'] = (data) => {
  daycareDatesFrom.value = data.start
  daycareDatesUntil.value = data.end
}
// const { data: daycareDates, execute: executeDaycareDates } = useQuery(
//   'employee.getDaycareDates',
//   {
//     args: reactive({
//       customerId: id,
//       from: daycareDatesFrom,
//       until: daycareDatesUntil,
//       status: daycareDatesStatus
//     }),
//     reactive: false
//   }
// )
// watch(
//   [id, daycareDatesFrom, daycareDatesUntil, daycareDatesStatus],
//   ([
//     newId,
//     newDaycareDatesFrom,
//     newDaycareDatesUntil,
//     newDaycareDatesStatus
//   ]) => {
//     if (
//       newId &&
//       newDaycareDatesFrom &&
//       newDaycareDatesUntil &&
//       newDaycareDatesStatus
//     )
//       executeDaycareDates()
//   }
// )
const events = computed(() =>
  daycareDates.value?.map((daycareDate) => ({
    id: daycareDate.id,
    bgcolor: DAYCARE_DATE_COLORS[daycareDate.status],
    title: daycareDate.pets.map((pet) => pet.name).join(', '),
    petNames: daycareDate.pets.map((pet) => pet.name),
    petIds: daycareDate.pets.map((pet) => pet.id),
    date: daycareDate.date,
    details: daycareDate.customer?.lastName,
    // details: lang.value.daycare.status[daycareDate.status],
    icon: DAYCARE_DATE_ICONS[daycareDate.status]
  }))
)

const updateDialogRef = ref<typeof ResponsiveDialog>()
const updateCustomerFormRef = ref<typeof CustomerForm>()
const openUpdateDialog: InstanceType<
  typeof CustomerCard
>['$props']['onUpdate'] = ({ data }) => {
  updateDialogRef.value?.functions.open()
  nextTick(() => {
    updateCustomerFormRef.value?.functions.setValue(data)
  })
}

const update: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = async ({ done }) => {
  const afterUpdate = (success?: boolean) => {
    done(success)
    execute()
  }
  updateCustomerFormRef.value?.functions.submit({ done: afterUpdate })
}

const updateCustomer: InstanceType<
  typeof CustomerForm
>['$props']['onSubmit'] = async ({ customer, done }) => {
  customer = extend(true, {}, customer)
  delete customer.customerId

  try {
    await updateCustomerMutation(customer)

    done()
    await execute()
  } catch (e) {
    console.error(e)
  }

  // const result = useMutation('employee.updateCustomer', {
  //   args: customer as WithRequired<typeof customer, 'id'>,
  //   immediate: true
  // })

  // await result.immediatePromise

  // done(!result.error.value)
}

const openBookings = () =>
  router.push({
    path: `/employee/bookings/${bookings.value
      ?.map((booking) => booking.id)
      .join('/')}`
  })

const openPets = () =>
  router.push({
    path: `/employee/pets/${pets.value?.map((pet) => pet.id).join('/')}`
  })

const {
  customers: filteredCustomers,
  searchPhrase: customerSearchPhrase,
  customerIds,
  refetch: refetchSearchCustomers
} = useEmployeeSearchCustomersQuery()

const { mutateAsync: createBookingMutation } =
  useEmployeeCreateBookingMutation()
const { mutateAsync: createDaycareDatesMutation } =
  useEmployeeCreateDaycareDatesMutation()

// const filteredCustomers = ref<Customer[]>([])

const onFilterCustomers: InstanceType<
  typeof CustomerSelect
>['$props']['onFilter'] = async ({ searchPhrase, ids, done }) => {
  customerSearchPhrase.value = searchPhrase
  customerIds.value = ids
  // const result = useQuery('employee.searchCustomers', {
  //   args: { searchPhrase, ids },
  //   immediate: true
  // })

  // await result.immediatePromise

  // if (result.data.value) filteredCustomers.value = result.data.value

  if (done) done()
}

const createBookingFormRef = ref<typeof BookingForm>()
const createBookingDialogRef = ref<typeof ResponsiveDialog>()
const openCreateBookingDialog = () => {
  createBookingDialogRef.value?.functions.open()
}

const createBooking: InstanceType<
  typeof BookingForm
>['$props']['onSubmit'] = async ({ data, done }) => {
  delete data.customerId

  try {
    await createBookingMutation({
      ...data,
      customerId: id.value
    })

    done()
    await execute()
  } catch (e) {
    console.error(e)
  }

  // const result = useMutation('employee.createBooking', {
  //   args: { ...data, customerId: id.value } as WithRequired<typeof data, 'id'>,
  //   immediate: true
  // })

  // await result.immediatePromise

  // done(!result.error.value)
  // if (!result.error.value) {
  //   await executeBookings()
  // }
}

const submitBooking: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = async ({ done }) => {
  const afterCreate = (success?: boolean) => {
    done(success)
    execute()
  }
  createBookingFormRef.value?.functions.submit({ done: afterCreate })
}

const createDaycareFormRef = ref<typeof DaycareForm>()
const createDaycareDialogRef = ref<typeof ResponsiveDialog>()

const openCreateDaycareDialog = () => {
  createDaycareDialogRef.value?.functions.open()
}

const submitDaycare: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = async ({ done }) => {
  const afterCreate = (success?: boolean) => {
    done(success)
    execute()
  }
  createDaycareFormRef.value?.functions.submit({ done: afterCreate })
}

const createDaycare: InstanceType<
  typeof DaycareForm
>['$props']['onSubmit'] = async ({ data, done }) => {
  try {
    await createDaycareDatesMutation(
      data.map((daycareDate) => ({
        ...daycareDate,
        customerId: id.value
      }))
    )

    // The in-form submit button has no dialog `done` — see
    // `account/DaycarePage` — so guard it and close the dialog unconditionally.
    if (done) done()
    createDaycareDialogRef.value?.functions.close()
    await execute()
  } catch (e) {
    console.error(e)
  }

  // const result = useMutation('employee.createDaycareDates', {
  //   args: data.map((daycareDate) => ({
  //     ...daycareDate,
  //     customerId: id.value
  //   })),
  //   immediate: true
  // })

  // await result.immediatePromise

  // if (!result.error.value) {
  //   await executeDaycareDates()
  // }
  // done(!result.error.value)
}

const updateDaycareSubscriptionDialogRef = ref<typeof ResponsiveDialog>()
const updateDaycareSubscriptionFormRef =
  ref<typeof CustomerDaycareSubscriptionForm>()
const openUpdateDaycareSubscriptionDialog: InstanceType<
  typeof CustomerDaycareSubscriptionsList
>['$props']['onUpdate'] = ({ data }) => {
  updateDaycareSubscriptionDialogRef.value?.functions.open()
  nextTick(() => {
    updateDaycareSubscriptionFormRef.value?.functions.setValue({
      id: data.id,
      expirationDate: data.expirationDate
    })
  })
}

const submitUpdateDaycareSubscription: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = async ({ done }) => {
  const afterUpdate = (success?: boolean) => {
    done(success)
    execute()
  }
  updateDaycareSubscriptionFormRef.value?.functions.submit({
    done: afterUpdate
  })
}

const updateDaycareSubscription: InstanceType<
  typeof CustomerDaycareSubscriptionForm
>['$props']['onSubmit'] = async ({ data, done }) => {
  try {
    await updateDaycareSubscriptionMutation(data)

    done()
    await execute()
  } catch (e) {
    console.error(e)
  }
}

onMounted(async () => {
  await executeCategories()
  if (id.value) {
    await Promise.all([
      execute(),
      // executeContactPeople(),
      // executePets(),
      // executeBookings(),
      executeCategories(),
      executeServices()
      // executeCustomerDaycareSubscriptions()
    ])
  }
  await refetchSearchCustomers()
})
</script>
