<template>
  <!-- Two bands, the same grammar as the staff bookings page: what is still to come, and everything
       else. The notices are rows of one column above them, not floating banners — each is a bordered
       line with its own icon, and the text keeps a readable measure at 1440. -->
  <q-page class="q-page--flush">
    <page-header :title="lang.booking.title">
      <template #actions>
        <q-btn
          outline
          no-caps
          icon="i-mdi-add"
          data-testid="create-booking"
          :disable="petsStatus === 'pending'"
          :label="lang.account.overview.bookStay"
          @click="openCreate"
        />
      </template>
    </page-header>

    <!-- A failed request is a page-level fact: the bands below would read as "you have no bookings". -->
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
            <span class="notice__text">{{
              lang.information.messages.missingVaccinations
            }}</span>
          </div>
          <div
            class="flex items-start gap-3 px-4 py-3 border border-solid border-[var(--q-outline-variant)] rounded-[3px]"
          >
            <q-icon
              name="i-mdi-info"
              color="info"
              size="20px"
              class="shrink-0"
            />
            <span class="notice__text">
              {{ lang.booking.messages.changeDaycareToBooking }}
              <br />
              {{ lang.booking.messages.editBooking }}
            </span>
          </div>
        </div>
      </div>

      <!-- Bookings hang off the pets the customer registered; without them the band says where the
           prerequisite is instead of counting zero. -->
      <section-band v-if="!petsData?.length" :title="lang.booking.title">
        <div class="px-3 py-6 text-center text-[13px] text-on-surface-variant">
          <router-link class="q-link" to="/account/pets">{{
            lang.booking.messages.addPets
          }}</router-link>
        </div>
      </section-band>

      <template v-else>
        <section-band
          :title="lang.booking.messages.upcomingBookings"
          :count="upcomingBookings?.length ?? 0"
        >
          <booking-expansion-item
            v-for="booking in upcomingBookings"
            :key="booking.id"
            :model-value="booking"
            show-icon
            stack-notes
            show-stay-dates
            @update="openUpdateDialog"
            @cancel="cancelBooking"
          />
          <div
            v-if="!upcomingBookings?.length"
            class="px-3 py-6 text-center text-[13px] text-on-surface-variant"
          >
            {{ lang.booking.messages.noUpcomingBookings }}
          </div>
        </section-band>

        <section-band
          v-if="otherBookings?.length"
          :title="lang.booking.messages.otherBookings"
          :count="otherBookings.length"
        >
          <booking-expansion-item
            v-for="booking in otherBookings"
            :key="booking.id"
            :model-value="booking"
            show-icon
            stack-notes
            show-stay-dates
            @update="openUpdateDialog"
            @cancel="cancelBooking"
          />
        </section-band>
      </template>
    </template>
  </q-page>

  <responsive-dialog
    ref="updateDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="update"
  >
    <booking-form
      ref="updateBookingFormRef"
      :pets="pets"
      :services="servicesData"
      :terms-and-conditions-url="termsAndConditionsUrl"
      :hide-approved-after-down-payment="
        !configuration.INTEGRATIONS?.slimfact.host
      "
      @submit="updateBooking"
    ></booking-form>
  </responsive-dialog>
  <responsive-dialog
    ref="createDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="create"
  >
    <booking-form
      ref="createBookingFormRef"
      :pets="pets"
      :services="servicesData"
      :terms-and-conditions-url="termsAndConditionsUrl"
      :hide-approved-after-down-payment="
        !configuration.INTEGRATIONS?.slimfact.host
      "
      @submit="createBooking"
    ></booking-form>
  </responsive-dialog>
</template>

<script lang="ts">
export default {
  name: 'AccountBookingsPage'
}
</script>

<script setup lang="ts">
import { ref, nextTick, onMounted, computed } from 'vue'
import { ResourcePage, ResponsiveDialog } from '@simsustech/quasar-components'
import BookingForm from '../../../components/booking/BookingForm.vue'
import BookingItem from '../../../components/booking/BookingItem.vue'
import BookingExpansionItem from '../../../components/booking/BookingExpansionItem.vue'
import PageHeader from '../../../components/shell/PageHeader.vue'
import SectionBand from '../../../components/shell/SectionBand.vue'
import PageState from '../../../components/States/PageState.vue'
import { useLang } from '../../../lang/index.js'
import { announce } from '../../../announce.js'
import { extend } from 'quasar'
import { useConfiguration } from '../../../configuration.js'
import { isTRPCClientError } from '../../../trpc.js'
import { useRouter } from 'vue-router'
import { BOOKING_STATUS } from '@petboarding/tools/constants'
import { useQuasar } from 'quasar'
import { usePublicGetServicesQuery } from '../../../queries/public.js'
import { useAccountGetPetsQuery } from '../../../queries/account/pet.js'
import {
  useAccountCancelBookingMutation,
  useAccountCreateBookingMutation,
  useAccountUpdateBookingMutation
} from '../../../mutations/account/booking.js'
import { useAccountGetBookingsQuery } from '../../../queries/account/booking.js'
import { useAccountGetCustomerQuery } from '../../../queries/account/customer.js'

const router = useRouter()

const openCreate = () => {
  // A booking is made of a pet: without one the click is the way to create the prerequisite, not a
  // dialog whose pet picker would be empty. While the pets query is still in flight the answer is
  // unknown, so the click is ignored rather than answered with a redirect the customer did not ask
  // for — the header button is disabled for exactly that window.
  if (petsStatus.value === 'pending') return
  if (!customerData.value) {
    router.push('/account/customer')
    return
  }
  if (!pets.value?.length) {
    router.push('/account/pets')
    return
  }
  openCreateDialog()
}

const $q = useQuasar()
const configuration = useConfiguration()

const lang = useLang()

const {
  services: servicesData,
  refetch: executeServices,
  status: servicesStatus,
  error: servicesError
} = usePublicGetServicesQuery()
const { customer: customerData } = useAccountGetCustomerQuery()
const {
  pets: petsData,
  refetch: executePets,
  status: petsStatus,
  error: petsError
} = useAccountGetPetsQuery()
const {
  bookings: data,
  refetch: execute,
  status: bookingsStatus,
  error: bookingsError
} = useAccountGetBookingsQuery()

/**
 * The bookings are the list, the pets decide whether there can be any, and the services are what a
 * booking is made of — any of the three failing is a page-level fact, so the retry runs all three.
 */
const failedEntry = computed(() =>
  [
    { status: bookingsStatus.value, error: bookingsError.value },
    { status: petsStatus.value, error: petsError.value },
    { status: servicesStatus.value, error: servicesError.value }
  ].find((entry) => entry.status === 'error')
)
const failed = computed(() => Boolean(failedEntry.value))
const pending = computed(
  () =>
    bookingsStatus.value === 'pending' ||
    petsStatus.value === 'pending' ||
    servicesStatus.value === 'pending'
)
const errorMessage = computed(() => {
  const error = failedEntry.value?.error
  return error instanceof Error ? error.message : undefined
})

const retry = async () => {
  await executePets()
  await executeServices()
  await execute()
}

const { mutateAsync: createBookingMutation } = useAccountCreateBookingMutation()
const { mutateAsync: updateBookingMutation } = useAccountUpdateBookingMutation()
const { mutateAsync: cancelBookingMutation } = useAccountCancelBookingMutation()

const pets = computed(() =>
  petsData.value?.filter((pet) => pet.deceased === false)
)

const missingVaccinations = computed(() =>
  pets.value?.some(
    (pet) =>
      pet.hasRequiredVaccinations === false ||
      pet.vaccinations?.every((vaccination) => vaccination.hasExpired)
  )
)

const upcomingBookings = computed(() =>
  data.value?.filter(
    (booking) =>
      (booking.status?.status === BOOKING_STATUS.APPROVED ||
        booking.status?.status === BOOKING_STATUS.PENDING ||
        booking.status?.status === BOOKING_STATUS.AWAITING_DOWNPAYMENT) &&
      booking.endDate >= new Date().toISOString().slice(0, 10)
  )
)
const otherBookings = computed(() =>
  data.value
    ?.filter(
      (booking) =>
        !upcomingBookings.value
          ?.map((upcomingBooking) => upcomingBooking.id)
          .includes(booking.id)
    )
    .sort((a, b) => (a.startDate > b.startDate ? -1 : 1))
)

const termsAndConditionsUrl = computed(
  () =>
    configuration.value.TERMS_AND_CONDITIONS_URL || '/print/termsandconditions'
)

const updateBookingFormRef = ref<typeof BookingForm>()
const createBookingFormRef = ref<typeof BookingForm>()
const updateDialogRef = ref<typeof ResponsiveDialog>()
const createDialogRef = ref<typeof ResponsiveDialog>()
// const updateDialogOpened = ref(false)
const openUpdateDialog: InstanceType<
  typeof ResourcePage
>['$props']['onUpdate'] = ({ data }) => {
  updateDialogRef.value?.functions.open()
  nextTick(() => {
    updateBookingFormRef.value?.functions.setValue(data)
  })
}

const openCreateDialog: InstanceType<
  typeof ResourcePage
>['$props']['onCreate'] = () => {
  createDialogRef.value?.functions.open()
}

const update: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = async ({ done }) => {
  updateBookingFormRef.value?.functions.submit({ done })
}

const create: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = async ({ done }) => {
  createBookingFormRef.value?.functions.submit({ done })
}

const updateBooking: InstanceType<
  typeof BookingForm
>['$props']['onSubmit'] = async ({ data, done }) => {
  data = extend(true, {}, data)
  delete data.customerId

  try {
    await updateBookingMutation(data)

    done()
    await execute()
    announce(lang.value.listPages.savedBooking)
    $q.notify({
      type: 'positive',
      message: lang.value.listPages.savedBooking
    })
  } catch (e) {
    $q.notify({
      type: 'negative',
      message: lang.value.listPages.saveFailed
    })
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

      // The cancellation is the outcome; the refetch is a courtesy. Telling the customer "nothing
      // was changed" because the list behind the dialog answered slowly is a lie about their stay.
      done()
      announce(lang.value.listPages.cancelledBooking)
      $q.notify({
        type: 'positive',
        message: lang.value.listPages.cancelledBooking
      })
      await execute().catch(() => undefined)
    } catch (e) {
      // A refusal arrives as `PRECONDITION_FAILED` with the shop's sentence, and the client's own
      // error handler has already shown it: a second "Cancelling failed" toast would say the
      // opposite of what the first one explained.
      if (isTRPCClientError(e) && e.data?.code === 'PRECONDITION_FAILED') {
        return
      }
      $q.notify({
        type: 'negative',
        message: lang.value.listPages.cancelFailed
      })
    }
  }
}

const createBooking: InstanceType<
  typeof BookingForm
>['$props']['onSubmit'] = async ({ data, done }) => {
  delete data.customerId

  try {
    await createBookingMutation(data)

    done()
    $q.dialog({
      message: lang.value.booking.messages.submitted,
      persistent: true
    })

    await execute()
  } catch (e) {
    $q.notify({
      type: 'negative',
      message: lang.value.listPages.saveFailed
    })
  }
}

onMounted(async () => {
  await executePets()
  await executeServices()
  await execute()
})
</script>

<style scoped>
/* Raster's body voice, stated once for every notice line. */
.notice__text {
  font: var(--q-body-large);
  color: var(--q-on-surface);
  min-width: 0;
}
</style>
