<template>
  <!-- Two bands, the same grammar as the day overview's: what is still to come, and everything else.
       The page had been a bare list on the padding with no title, and with no ids in the route it had
       nothing to list at all — it read as a blank page. -->
  <q-page class="q-page--flush">
    <page-header :title="lang.booking.title">
      <!-- A booking taken at the desk is a booking a customer phoned in: the person is named first,
           because the pets and the dates belong to that record. -->
      <template #actions>
        <q-btn
          unelevated
          no-caps
          color="primary"
          icon="i-mdi-add"
          data-testid="create-booking"
          :label="lang.booking.addTitle"
          @click="openCreateDialog"
        />
      </template>
    </page-header>

    <!-- A rejected request is a fact about the page, not an empty day: it takes the list's place
         and offers the retry. Loading and the two empty answers follow it, in that order. -->
    <page-state
      v-if="failed"
      state="error"
      :error="errorMessage"
      @retry="retryAll"
    />
    <page-state v-else-if="isLoading" state="loading" :rows="6" />
    <page-state
      v-else-if="!shown.length"
      :state="ids.length ? 'empty' : 'empty-first'"
      @clear-filters="clearFilters"
    />

    <section-band
      v-else
      :title="lang.booking.messages.inHouse"
      :count="inHouseBookings.length"
    >
      <booking-expansion-item
        v-for="booking in inHouseBookings"
        :key="booking.id"
        :model-value="booking"
        show-edit-button
        show-history
        show-icon
        show-booking-services-edit-button
        @update="openUpdateDialog"
        @cancel="cancelBooking"
        @open-customer="openCustomer"
        @update-booking-invoice="updateBookingInvoice"
        @update-booking-service="openUpdateBookingServiceDialog"
      />
      <div
        v-if="!inHouseBookings.length"
        class="px-3 py-6 text-center text-[13px] text-on-surface-variant"
      >
        {{ lang.listPages.emptyBookings }}
      </div>
    </section-band>

    <section-band
      v-if="upcomingBookings.length"
      :title="lang.booking.messages.upcomingBookings"
      :count="upcomingBookings.length"
    >
      <booking-expansion-item
        v-for="booking in upcomingBookings"
        :key="booking.id"
        :model-value="booking"
        show-edit-button
        show-history
        show-icon
        show-booking-services-edit-button
        @update="openUpdateDialog"
        @cancel="cancelBooking"
        @open-customer="openCustomer"
        @update-booking-invoice="updateBookingInvoice"
        @update-booking-service="openUpdateBookingServiceDialog"
      />
    </section-band>

    <section-band
      v-if="endedBookings.length"
      :title="lang.booking.messages.endedBookings"
      :count="endedBookings.length"
    >
      <booking-expansion-item
        v-for="booking in endedBookings"
        :key="booking.id"
        :model-value="booking"
        show-edit-button
        show-history
        show-icon
        show-booking-services-edit-button
        @update="openUpdateDialog"
        @cancel="cancelBooking"
        @open-customer="openCustomer"
        @update-booking-invoice="updateBookingInvoice"
        @update-booking-service="openUpdateBookingServiceDialog"
      />
    </section-band>

    <section-band
      v-if="cancelledBookings.length"
      :title="lang.booking.messages.cancelledBookings"
      :count="cancelledBookings.length"
    >
      <booking-expansion-item
        v-for="booking in cancelledBookings"
        :key="booking.id"
        :model-value="booking"
        show-edit-button
        show-history
        show-icon
        show-booking-services-edit-button
        @update="openUpdateDialog"
        @cancel="cancelBooking"
        @open-customer="openCustomer"
        @update-booking-invoice="updateBookingInvoice"
        @update-booking-service="openUpdateBookingServiceDialog"
      />
    </section-band>

    <responsive-dialog
      ref="createDialogRef"
      padding
      :icons="{ close: 'i-mdi-close' }"
      persistent
      @submit="create"
    >
      <template #title>{{ lang.booking.addTitle }}</template>
      <div class="column gap-3">
        <customer-select
          v-model="newCustomerId"
          :label="lang.customer.customer"
          :filtered-options="filteredCustomers"
          @filter="onFilterCustomers"
        />
        <div
          v-if="!newCustomerId"
          class="text-[12.5px] text-[var(--q-on-surface-variant)]"
        >
          {{ lang.listPages.emptyCustomers }}
        </div>
        <booking-form
          v-else
          ref="createBookingFormRef"
          :pets="newCustomerPets"
          :services="servicesData"
          allow-hidden-services
          ignore-terms-and-conditions
          allow-past-dates
          @submit="createBooking"
        ></booking-form>
      </div>
    </responsive-dialog>
    <responsive-dialog
      ref="updateDialogRef"
      padding
      :icons="{ close: 'i-mdi-close' }"
      persistent
      @submit="update"
    >
      <template #title>{{ lang.booking.title }}</template>
      <booking-form
        ref="updateBookingFormRef"
        :pets="petsData"
        :services="servicesData"
        allow-hidden-services
        ignore-terms-and-conditions
        hide-approved-after-down-payment
        allow-past-dates
        @submit="updateBooking"
      ></booking-form>
    </responsive-dialog>
    <responsive-dialog
      ref="updateBookingServiceDialogRef"
      padding
      :icons="{ close: 'i-mdi-close' }"
      @submit="submitBookingService"
    >
      <booking-service-form
        ref="updateBookingServiceFormRef"
        @submit="updateBookingService"
      ></booking-service-form>
    </responsive-dialog>
  </q-page>
</template>

<script lang="ts">
export default {
  name: 'EmployeeBookingsPage'
}
</script>

<script setup lang="ts">
import { ref, onMounted, nextTick, computed, watch } from 'vue'
import { onBeforeRouteUpdate, useRoute, useRouter } from 'vue-router'
import BookingExpansionItem, {
  type OpenCustomerHandler,
  type UpdateBookingInvoiceHandler
} from '../../components/booking/BookingExpansionItem.vue'
import BookingItem from '../../components/booking/BookingItem.vue'
import { ResponsiveDialog } from '@simsustech/quasar-components'
import BookingForm from '../../components/booking/BookingForm.vue'
import { extend, useQuasar } from 'quasar'
import { useLang } from '../../lang/index.js'
import PageHeader from 'src/components/shell/PageHeader.vue'
import PageState from 'src/components/States/PageState.vue'
import SectionBand from 'src/components/shell/SectionBand.vue'
import { BOOKING_STATUS } from '@petboarding/tools/constants'
import BookingServiceForm from '../../components/booking/BookingServiceForm.vue'
import {
  useEmployeeGetBookingsByIdsQuery,
  useEmployeeGetBookingsQuery
} from 'src/queries/employee/booking.js'
import { useEmployeeGetPetsByCustomerId } from 'src/queries/employee/pet.js'
import {
  useEmployeeCancelBookingMutation,
  useEmployeeUpdateBookingInvoiceMutation,
  useEmployeeUpdateBookingMutation,
  useEmployeeUpdateBookingServiceMutation
} from 'src/mutations/employee/booking.js'
import { useEmployeeGetBookingServiceQuery } from 'src/queries/employee/bookingService.js'
import { usePublicGetServicesQuery } from 'src/queries/public.js'
import CustomerSelect from '../../components/employee/CustomerSelect.vue'
import { useEmployeeSearchCustomersQuery } from 'src/queries/employee/customer.js'
import { useEmployeeCreateBookingMutation } from 'src/mutations/employee/booking.js'

const lang = useLang()
const route = useRoute()
const router = useRouter()
const $q = useQuasar()

const {
  bookings: data,
  refetch: execute,
  ids,
  isLoading: isLoadingIds,
  error: errorIds
} = useEmployeeGetBookingsByIdsQuery()
const {
  pets: petsData,
  refetch: executePets,
  customerId
} = useEmployeeGetPetsByCustomerId()
const {
  bookingService,
  refetch: executeBookingService,
  id: bookingServiceId
} = useEmployeeGetBookingServiceQuery()
const { services: servicesData, refetch: executeServices } =
  usePublicGetServicesQuery()

const { mutateAsync: updateBookingMutation } =
  useEmployeeUpdateBookingMutation()

const { mutateAsync: updateBookingServiceMutation } =
  useEmployeeUpdateBookingServiceMutation()

const { mutateAsync: cancelBookingMutation } =
  useEmployeeCancelBookingMutation()

const { mutateAsync: updateBookingInvoiceMutation } =
  useEmployeeUpdateBookingInvoiceMutation()

const { mutateAsync: createBookingMutation } =
  useEmployeeCreateBookingMutation()

/**
 * A booking taken at the desk: the customer is named first, and the form that follows offers that
 * customer's own pets. The id is the one the list already uses, so the dialog and the page cannot
 * disagree about which customer a booking belongs to.
 */
const { customers: filteredCustomers, searchPhrase } =
  useEmployeeSearchCustomersQuery()
const newCustomerId = ref<number | null>(null)
/** The desk's customer field asks the list for whatever was typed; the list answers with rows. */
const onFilterCustomers = (value: string) => {
  searchPhrase.value = value
}

const createDialogRef = ref<typeof ResponsiveDialog>()
const createBookingFormRef = ref<typeof BookingForm>()
const { pets: newCustomerPets, customerId: newCustomerPetsCustomerId } =
  useEmployeeGetPetsByCustomerId()

watch(newCustomerId, (value) => {
  newCustomerPetsCustomerId.value = value ? Number(value) : null
})

const openCreateDialog = () => {
  newCustomerId.value = null
  createDialogRef.value?.functions.open()
}

const create: InstanceType<typeof ResponsiveDialog>['$props']['onSubmit'] = ({
  done
}) => {
  createBookingFormRef.value?.functions.submit({ done: afterCreate })
}

const afterCreate = (success?: boolean) => {
  execute()
}

const createBooking: InstanceType<
  typeof BookingForm
>['$props']['onSubmit'] = async ({ data, done }) => {
  try {
    await createBookingMutation({
      ...data,
      customerId: Number(newCustomerId.value)
    })
    announce(lang.value.booking.messages.submitted)
    done()
    await execute()
  } catch (error) {
    announce(error instanceof Error ? error.message : String(error), 'negative')
    done(false)
  }
}

ids.value = ((route.params.ids as string[]) || []).map((id) => Number(id))
onBeforeRouteUpdate((to) => {
  if (to.params.ids && Array.isArray(to.params.ids)) {
    ids.value = to.params.ids.map((id) => Number(id))
  }
})

// No ids in the route is the normal case: the page lists what the shop has coming, not a set of ids
// somebody linked to. The window is the query's own (two years back, one year ahead).
const windowQuery = useEmployeeGetBookingsQuery()
const shown = computed(() =>
  ids.value.length ? (data.value ?? []) : (windowQuery.bookings.value ?? [])
)

// The list is fed by one of two queries, so the failure that blanks it is whichever one is reading
// for the current route. The pets, service and booking-service queries feed the dialogs only; a
// failure there cannot blank a list that rendered from its own answer, but the retry still asks all
// five, because a person pressing it wants the page whole.
const listError = computed(() =>
  ids.value.length ? errorIds.value : windowQuery.error.value
)
const failed = computed(() => listError.value !== null)
const errorMessage = computed(
  () => (listError.value as Error | null)?.message ?? undefined
)
const isLoading = computed(() =>
  ids.value.length ? isLoadingIds.value : windowQuery.isLoading.value
)

const retryAll = async () => {
  await Promise.all([
    execute(),
    windowQuery.refetch(),
    executePets(),
    executeBookingService(),
    executeServices()
  ])
}

// Clearing the "nothing matched" case means dropping the ids the route asked for.
const clearFilters = () => router.push({ path: '/employee/bookings' })

// Four states, because they are four different answers: the pet is here now, the pet is arriving,
// the stay is over, the stay was called off. "Upcoming" used to mean all of the first three and "other"
// the rest, so a booking that began two years ago sat at the top of the same list as next week's.
const today = computed(() => new Date().toISOString().slice(0, 10))
const liveStatuses = new Set<string>([
  BOOKING_STATUS.APPROVED,
  BOOKING_STATUS.PENDING,
  BOOKING_STATUS.AWAITING_DOWNPAYMENT
])
const byStatus = (booking: { status?: { status?: string } }) =>
  booking.status?.status
// Two statuses mean called off: a canceled booking inside the cancellation period and one outside it.
const isCancelled = (booking: { status?: { status?: string } }) =>
  byStatus(booking) === BOOKING_STATUS.CANCELED ||
  byStatus(booking) === BOOKING_STATUS.CANCELED_OUTSIDE_PERIOD

const inHouseBookings = computed(() =>
  shown.value.filter(
    (booking) =>
      liveStatuses.has(byStatus(booking) ?? '') &&
      booking.startDate <= today.value &&
      booking.endDate >= today.value
  )
)
const upcomingBookings = computed(() =>
  shown.value.filter(
    (booking) =>
      liveStatuses.has(byStatus(booking) ?? '') &&
      booking.startDate > today.value
  )
)
const endedBookings = computed(() =>
  shown.value
    .filter(
      (booking) =>
        booking.endDate < today.value &&
        byStatus(booking) !== BOOKING_STATUS.CANCELLED
    )
    .sort((a, b) => (a.startDate < b.startDate ? 1 : -1))
)
const cancelledBookings = computed(() =>
  shown.value
    .filter((booking) => isCancelled(booking))
    .sort((a, b) => (a.startDate < b.startDate ? 1 : -1))
)

const updateBookingFormRef = ref<typeof BookingForm>()
const updateDialogRef = ref<typeof ResponsiveDialog>()

const update: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = async ({ done }) => {
  const afterUpdate = (success?: boolean) => {
    done(success)
    execute()
  }
  updateBookingFormRef.value?.functions.submit({ done: afterUpdate })
}

const openUpdateDialog: InstanceType<
  typeof BookingExpansionItem
>['$props']['onUpdate'] = ({ data }) => {
  customerId.value = data.customerId
  executePets()
  updateDialogRef.value?.functions.open()
  nextTick(() => {
    updateBookingFormRef.value?.functions.setValue(data)
  })
}

const updateBooking: InstanceType<
  typeof BookingForm
>['$props']['onSubmit'] = async ({ data, done }) => {
  data = extend(true, {}, data)

  try {
    await updateBookingMutation(data)
    done(true)
  } catch (e) {
    done(false)
  }
}

const cancelBooking: InstanceType<
  typeof BookingItem
>['$props']['onCancel'] = async ({ data: { booking, reason }, done }) => {
  if (booking.id) {
    try {
      await cancelBookingMutation({
        id: booking.id,
        reason
      })
      done(true)
      await execute()
    } catch (e) {
      done(false)
    }
  }
}

const updateBookingInvoice: UpdateBookingInvoiceHandler = async ({
  data,
  done
}) => {
  if (data.id) {
    try {
      await updateBookingInvoiceMutation(data.id)
      done(true)
      $q.notify({
        icon: 'i-mdi-check-circle',
        color: 'positive',
        message: lang.value.booking.messages.invoiceSynchronized
      })
      await execute()
    } catch (e) {
      done(false)
    }
  }
}

const openCustomer: OpenCustomerHandler = ({ id }) =>
  router.push(`/employee/customers/${id}`)

const updateBookingServiceDialogRef = ref<typeof ResponsiveDialog>()
const updateBookingServiceFormRef = ref<typeof BookingServiceForm>()
const openUpdateBookingServiceDialog: InstanceType<
  typeof BookingExpansionItem
>['$props']['onUpdateBookingService'] = async ({ data, done }) => {
  if (data.id) {
    bookingServiceId.value = data.id
    await executeBookingService()

    updateBookingServiceDialogRef.value?.functions.open()
    nextTick(() => {
      updateBookingServiceFormRef.value?.functions.setValue(
        bookingService.value
      )
    })
  }
}
const submitBookingService: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = async ({ done }) => {
  updateBookingServiceFormRef.value?.functions.submit({ done })
}

const updateBookingService: InstanceType<
  typeof BookingServiceForm
>['$props']['onSubmit'] = async ({ data, done }) => {
  try {
    await updateBookingServiceMutation(data)
    if (done) done(true)
    await execute()
  } catch (e) {
    if (done) done(false)
  }
}

onMounted(async () => {
  if (data.value?.[0]) {
    customerId.value = data.value[0].customerId
    await executePets()
  } else {
    customerId.value = null
  }
  await executeServices()
  if (route.params.ids) await execute()
})
</script>
