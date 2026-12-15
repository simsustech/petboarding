<template>
  <!-- The page owns its frame: a head band that says who this is, then bands of rows. The picker is
       navigation, so it sits on the header line beside the title instead of above the record as a
       full-width field, and its hint line is gone - a placeholder says it once, inside the field. -->
  <q-page class="q-page--flush">
    <page-header
      :title="customerName || lang.customer.title"
      :context="id ? lang.customer.title : lang.listPages.emptyCustomers"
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

    <!-- The record has the same four states as every list: a rejected request names itself and
         offers the retry, a pending one shows its geometry, and "nothing here" is two different
         sentences depending on whether the search was used. -->
    <page-state
      v-if="failed"
      state="error"
      :error="errorMessage"
      @retry="retryAll"
    />
    <page-state v-else-if="isLoading" state="loading" :rows="8" />
    <page-state
      v-else-if="!data"
      :state="id ? 'empty' : 'empty-first'"
      @clear-filters="clearFilters"
    />

    <div v-else class="pb-6">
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
        <div
          class="px-3 py-2 border-t border-solid border-[var(--q-outline-variant)] text-[12px] text-[var(--q-on-surface-variant)]"
        >
          {{ lang.customer.messages.addressAdminOnly }}
        </div>
      </section-band>

      <section-band
        v-if="contactPeople"
        :title="lang.contactPerson.title"
        :count="contactPeople.length"
      >
        <template #actions>
          <q-btn
            flat
            no-caps
            dense
            :label="lang.contactPerson.addTitle"
            icon="i-mdi-add"
            data-testid="create-contact-person"
            @click="openCreateContactPersonDialog"
          />
        </template>
        <q-list separator>
          <contact-person-item
            v-for="contactPerson in contactPeople"
            :key="contactPerson.id"
            :model-value="contactPerson"
            @update="openUpdateContactPersonDialog"
            @delete="confirmDeleteContactPerson"
          />
          <q-item v-if="!contactPeople.length">
            <q-item-section
              class="text-[12.5px] text-[var(--q-on-surface-variant)]"
            >
              {{ lang.listPages.emptyContactPeople }}
            </q-item-section>
          </q-item>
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
          <q-item v-if="!pets.length">
            <q-item-section
              class="text-[12.5px] text-[var(--q-on-surface-variant)]"
            >
              {{ lang.listPages.noPets }}
            </q-item-section>
          </q-item>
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
        <!-- Earlier bookings are history, not today's work — but history is rows, not a fold: the
             record's bands are open and the previous window is the last band's own labelled tail. -->
        <div
          v-if="otherBookings?.length"
          class="border-t border-[var(--q-outline-variant)]"
        >
          <q-item-label
            header
            class="text-[10px] uppercase tracking-[0.09em]"
            >{{
              `${lang.previous} — ${lang.booking.title} ${fromFormatted} – ${todayFormatted}`
            }}</q-item-label
          >
          <q-list separator>
            <booking-item
              v-for="booking in otherBookings"
              :key="booking.id"
              show-icon
              :model-value="booking"
            />
          </q-list>
        </div>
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
             filter), so it sits below the band that says "this customer has daycare at all" — stated,
             not folded, because a fold hid the only place the daycare days are visible. -->
        <div class="border-t border-[var(--q-outline-variant)]">
          <q-item-label
            header
            class="text-[10px] uppercase tracking-[0.09em]"
            >{{ lang.daycare.calendar }}</q-item-label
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
        </div>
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
      hide-address-block
      @submit="updateCustomer"
    ></customer-form>
  </responsive-dialog>

  <responsive-dialog
    ref="createContactPersonDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="submitCreateContactPerson"
  >
    <template #title>{{ lang.contactPerson.addTitle }}</template>
    <contact-person-form
      ref="createContactPersonFormRef"
      @submit="createContactPerson"
    ></contact-person-form>
  </responsive-dialog>

  <responsive-dialog
    ref="updateContactPersonDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="submitUpdateContactPerson"
  >
    <template #title>{{ lang.listPages.editContactPerson }}</template>
    <contact-person-form
      ref="updateContactPersonFormRef"
      @submit="updateContactPerson"
    ></contact-person-form>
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
import PageState from '../../components/States/PageState.vue'
import SectionBand from '../../components/shell/SectionBand.vue'
import CustomerCard from '../../components/customer/CustomerCard.vue'
import CustomerForm from '../../components/customer/CustomerForm.vue'
import { ResponsiveDialog } from '@simsustech/quasar-components'
import { useQueryCache } from '@pinia/colada'
import { date as dateUtil, extend } from 'quasar'
import { onBeforeRouteUpdate, useRoute, useRouter } from 'vue-router'
import BookingItem from '../../components/booking/BookingItem.vue'
import PetItem from '../../components/pet/PetItem.vue'
import ContactPersonItem from '../../components/contactperson/ContactPersonItem.vue'
import ContactPersonForm from '../../components/contactperson/ContactPersonForm.vue'
import { useLang } from '../../lang/index.js'
import { announce } from '../../announce.js'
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
import {
  useEmployeeCreateContactPersonMutation,
  useEmployeeUpdateContactPersonMutation,
  useEmployeeDeleteContactPersonMutation
} from 'src/mutations/employee/contactPerson.js'
import { useEmployeeUpdateCustomerDaycareSubscriptionMutation } from 'src/mutations/employee/customerDaycareSubscription.js'

const configuration = useConfiguration()
const route = useRoute()
const router = useRouter()
const lang = useLang()
const $q = useQuasar()

onBeforeRouteUpdate((to) => {
  if (to.params.id) {
    id.value = Number(to.params.id)
    execute()
  }
})

const setParam = (id: number) => router.push({ params: { id } })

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

const {
  services,
  refetch: executeServices,
  error: servicesError,
  isLoading: servicesLoading
} = usePublicGetServicesQuery()
const {
  categories,
  refetch: executeCategories,
  error: categoriesError,
  isLoading: categoriesLoading
} = usePublicGetCategories()

const { mutateAsync: updateCustomerMutation } =
  useEmployeeUpdateCustomerMutation()
const { mutateAsync: createContactPersonMutation } =
  useEmployeeCreateContactPersonMutation()
const { mutateAsync: updateContactPersonMutation } =
  useEmployeeUpdateContactPersonMutation()
const { mutateAsync: deleteContactPersonMutation } =
  useEmployeeDeleteContactPersonMutation()

const createContactPersonDialogRef = ref<typeof ResponsiveDialog>()
const updateContactPersonDialogRef = ref<typeof ResponsiveDialog>()
const updateContactPersonFormRef = ref<typeof ContactPersonForm>()
const createContactPersonFormRef = ref<typeof ContactPersonForm>()
const openCreateContactPersonDialog = () => {
  createContactPersonDialogRef.value?.functions.open()
}
const submitCreateContactPerson: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = ({ done }) => {
  createContactPersonFormRef.value?.functions.submit({ done })
}
const createContactPerson: InstanceType<
  typeof ContactPersonForm
>['$props']['onSubmit'] = async ({ contactPerson, done }) => {
  try {
    await createContactPersonMutation({
      ...contactPerson,
      customerId: id.value
    })

    done()
    createContactPersonDialogRef.value?.functions.close()
    await execute()
  } catch (e) {
    done(false)
    $q.notify({ type: 'negative', message: lang.value.serverError })
  }
}

/** The row the edit dialog is holding, so `update` writes that record and no other. */
const editingContactPerson = ref<ContactPerson | null>(null)

const openUpdateContactPersonDialog = ({ data }: { data: ContactPerson }) => {
  editingContactPerson.value = data
  updateContactPersonDialogRef.value?.functions.open()
  nextTick(() => {
    updateContactPersonFormRef.value?.functions.setValue(data)
  })
}

const submitUpdateContactPerson: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = ({ done }) => {
  updateContactPersonFormRef.value?.functions.submit({ done })
}

const updateContactPerson: InstanceType<
  typeof ContactPersonForm
>['$props']['onSubmit'] = async ({ contactPerson, done }) => {
  const record = editingContactPerson.value
  if (!record?.id) {
    done(false)
    return
  }
  try {
    await updateContactPersonMutation({ ...record, ...contactPerson })
    done()
    updateContactPersonDialogRef.value?.functions.close()
    await execute()
  } catch {
    done(false)
    $q.notify({ type: 'negative', message: lang.value.serverError })
  }
}

/**
 * Deleting a contact person is a prompt, not a bare click: the person is who the shop calls when
 * something happens to the pet, and the record has no undo.
 */
const confirmDeleteContactPerson = ({ data }: { data: ContactPerson }) => {
  $q.dialog({
    title: lang.value.listPages.deleteContactPerson,
    message: lang.value.listPages.deleteContactPersonConfirm(
      `${data.firstName} ${data.lastName}`
    ),
    cancel: true,
    persistent: true
  }).onOk(async () => {
    try {
      await deleteContactPersonMutation({ id: data.id })
      await execute()
    } catch {
      $q.notify({ type: 'negative', message: lang.value.serverError })
    }
  })
}

const { mutateAsync: updateDaycareSubscriptionMutation } =
  useEmployeeUpdateCustomerDaycareSubscriptionMutation()
if (route.params.id) id.value = Number(route.params.id)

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

const onChangeDate: InstanceType<
  typeof DaycareCalendarMonth
>['$props']['onChangeDate'] = (data) => {
  daycareDatesFrom.value = data.start
  daycareDatesUntil.value = data.end
}
const events = computed(() =>
  daycareDates.value?.map((daycareDate) => ({
    id: daycareDate.id,
    bgcolor: DAYCARE_DATE_COLORS[daycareDate.status],
    title: daycareDate.pets.map((pet) => pet.name).join(', '),
    petNames: daycareDate.pets.map((pet) => pet.name),
    petIds: daycareDate.pets.map((pet) => pet.id),
    date: daycareDate.date,
    details: daycareDate.customer?.lastName,
    icon: DAYCARE_DATE_ICONS[daycareDate.status]
  }))
)

const updateDialogRef = ref<typeof ResponsiveDialog>()
const updateCustomerFormRef = ref<typeof CustomerForm>()
const openUpdateDialog: InstanceType<
  typeof CustomerCard
>['$props']['onUpdate'] = (payload) => {
  // Two callers: the card emits `{ data }`, and the header action is a plain click whose argument
  // is the event (its `data` is undefined). Destructuring the event opened an *empty* form that
  // then failed its own required fields — the desk's Edit button saved nothing and said nothing.
  updateDialogRef.value?.functions.open()
  nextTick(() => {
    updateCustomerFormRef.value?.functions.setValue(payload?.data ?? data.value)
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
    done(false)
    $q.notify({ type: 'negative', message: lang.value.serverError })
  }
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
  refetch: refetchSearchCustomers,
  error: searchCustomersError,
  isLoading: searchCustomersLoading
} = useEmployeeSearchCustomersQuery()

/**
 * The record composable returns six data refs and one `refetch`, so the page reads the six cache
 * entries by the keys the query wrote. A rejected record and an old customer with no pets are the
 * same blank band without this — which is the defect this wave closes.
 */
const queryCache = useQueryCache()
const recordNames = [
  'employeeGetCustomer',
  'employeeGetContactPeople',
  'employeeGetPets',
  'employeeGetBookings',
  'employeeGetCustomerDaycareSubscriptions',
  'employeeGetDaycareDates'
]
const recordEntries = computed(() =>
  id.value
    ? recordNames.flatMap((name) =>
        queryCache.getEntries({ key: [name, id.value] })
      )
    : []
)
const failedEntry = computed(() =>
  recordEntries.value.find((entry) => entry.state.value.status === 'error')
)
const searchFailed = computed(
  () =>
    servicesError.value !== null ||
    categoriesError.value !== null ||
    searchCustomersError.value !== null
)
const failed = computed(() => Boolean(failedEntry.value) || searchFailed.value)
const errorMessage = computed(() => {
  const error =
    failedEntry.value?.state.value.error ??
    servicesError.value ??
    categoriesError.value ??
    searchCustomersError.value
  return error instanceof Error ? error.message : undefined
})
const isLoading = computed(
  () =>
    servicesLoading.value ||
    categoriesLoading.value ||
    searchCustomersLoading.value ||
    recordEntries.value.some((entry) => entry.state.value.status === 'pending')
)
const retryAll = async () => {
  await Promise.all([
    execute(),
    executeServices(),
    executeCategories(),
    refetchSearchCustomers()
  ])
}
// The page's only filter is the picker's id; clearing it returns to the search entry point.
const clearFilters = () => router.push({ path: '/employee/customers' })

const { mutateAsync: createBookingMutation } =
  useEmployeeCreateBookingMutation()
const { mutateAsync: createDaycareDatesMutation } =
  useEmployeeCreateDaycareDatesMutation()

const onFilterCustomers: InstanceType<
  typeof CustomerSelect
>['$props']['onFilter'] = async ({ searchPhrase, ids, done }) => {
  customerSearchPhrase.value = searchPhrase
  customerIds.value = ids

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
    done(false)
    $q.notify({ type: 'negative', message: lang.value.serverError })
  }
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
    if (done) done(false)
    $q.notify({ type: 'negative', message: lang.value.serverError })
  }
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
    done(false)
    $q.notify({ type: 'negative', message: lang.value.serverError })
  }
}

onMounted(async () => {
  await executeCategories()
  if (id.value) {
    await Promise.all([execute(), executeCategories(), executeServices()])
  }
  await refetchSearchCustomers()
})
</script>
