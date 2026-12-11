<template>
  <q-page class="q-page--flush">
    <page-header :title="lang.booking.title" :context="periodLine">
      <template #filters>
        <q-btn icon="i-mdi-search" flat dense :aria-label="lang.search">
          <q-menu class="q-pa-sm">
            <booking-status-select v-model="status" />

            <customer-select
              v-if="filteredCustomers"
              v-model="customerId"
              :label="lang.customer.customer"
              :filtered-options="filteredCustomers"
              @filter="onFilterCustomers"
            >
            </customer-select>
            <date-input
              v-model="from"
              :label="capitalizeFirstLetter(lang.booking.from)"
              format="DD-MM-YYYY"
              clearable
              :date="{
                noUnset: true,
                firstDayOfWeek: '1'
              }"
              :icons="{
                event: 'i-mdi-event',
                clear: 'i-mdi-clear'
              }"
            />
            <date-input
              v-model="until"
              :label="capitalizeFirstLetter(lang.booking.until)"
              format="DD-MM-YYYY"
              clearable
              :date="{
                noUnset: true,
                firstDayOfWeek: '1'
              }"
              :icons="{
                event: 'i-mdi-event',
                clear: 'i-mdi-clear'
              }"
            />
          </q-menu>
        </q-btn>
      </template>
    </page-header>

    <!-- Three facts decide what the list is: a failure, a request in flight, and a set that is
         empty because of the filters. They were one blank list before, which read as "no bookings". -->
    <page-state
      v-if="failed"
      state="error"
      :error="errorMessage"
      @retry="executeBookings"
    />
    <page-state v-else-if="isLoading" state="loading" :rows="6" />
    <page-state
      v-else-if="!bookingsData?.length"
      state="empty"
      @clear-filters="clearFilters"
    />

    <section-band v-else :title="lang.booking.title" :count="total">
      <q-list separator>
        <booking-expansion-item
          v-for="booking in bookingsData"
          :key="booking.id"
          :model-value="booking"
          :show-approval-buttons="
            ['pending', 'standby', 'rejected'].includes(booking.status.status)
          "
          :show-handle-cancelation-button="
            booking.status.status === 'canceledoutsideperiod'
          "
          show-booking-services-edit-button
          show-history
          @approve="approve"
          @reject="reject"
          @standby="standby"
          @reply="reply"
          @settle-cancelation="settleCancelation"
          @update-booking-service="openUpdateBookingServiceDialog"
          @open-customer="openCustomer"
          @update-booking-invoice="updateBookingInvoice"
        ></booking-expansion-item>
      </q-list>
      <div
        v-if="total > rowsPerPage"
        class="flex items-center justify-center px-3 py-3 border-t border-solid border-[var(--q-outline-variant)]"
      >
        <q-pagination
          v-model="page"
          :disable="!(total && page && rowsPerPage)"
          :max="Math.ceil(total / rowsPerPage)"
          :max-pages="5"
          direction-links
        />
      </div>
    </section-band>
  </q-page>
  <responsive-dialog
    ref="editorDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    button-type="send"
    @submit="submit"
  >
    <template #title>
      <a v-if="replyType">
        {{ lang.booking.replies[replyType] }}
      </a>
    </template>
    <q-checkbox
      v-if="replyType === 'approve'"
      v-model="skipDownPayment"
      color="primary"
      class="q-mb-sm"
    >
      <template #default>
        {{ lang.booking.messages.skipDownPayment }}
      </template>
    </q-checkbox>
    <email-input
      v-model:subject="replyEmailSubject"
      v-model:body="replyEmailBody"
    />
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
</template>

<script lang="ts">
export default {
  name: 'AdminBookingsPage'
}
</script>

<script setup lang="ts">
import { ref, onMounted, computed, nextTick } from 'vue'
import { date as dateUtil, useQuasar } from 'quasar'
import { BOOKING_STATUS } from '@petboarding/tools/constants'
import { useLang } from '../../lang/index.js'
import PageHeader from '../../components/shell/PageHeader.vue'
import PageState from '../../components/States/PageState.vue'
import SectionBand from '../../components/shell/SectionBand.vue'
import BookingStatusSelect from '../../components/booking/BookingStatusSelect.vue'
import BookingItem from '../../components/booking/BookingItem.vue'
import BookingExpansionItem, {
  type OpenCustomerHandler,
  type UpdateBookingInvoiceHandler
} from '../../components/booking/BookingExpansionItem.vue'
import { ResponsiveDialog } from '@simsustech/quasar-components'
import { EmailInput, DateInput } from '@simsustech/quasar-components/form'
import BookingServiceForm from '../../components/booking/BookingServiceForm.vue'
import { useRouter } from 'vue-router'
import CustomerSelect from '../../components/employee/CustomerSelect.vue'
import {
  useAdminGetBookingEmailQuery,
  useAdminGetBookingsQuery
} from '../../queries/admin/booking.js'
import { useEmployeeGetBookingServiceQuery } from '../../queries/employee/bookingService.js'
import { useAdminUpdateBookingServiceMutation } from '../../mutations/admin/bookingService.js'
import {
  useAdminApproveBookingMutation,
  useAdminBookingSettleCancellationMutation,
  useAdminRejectBookingMutation,
  useAdminReplyBookingMutation,
  useAdminStandbyBookingMutation
} from '../../mutations/admin/booking.js'
import { useEmployeeSearchCustomersQuery } from '../../queries/employee/customer.js'
import { useEmployeeUpdateBookingInvoiceMutation } from '../../mutations/employee/booking.js'

type REPLY_TYPES = ['approve', 'reject', 'standby', 'reply']

const router = useRouter()
const lang = useLang()
const $q = useQuasar()

const {
  bookings: data,
  refetch: executeBookings,
  customerId,
  from,
  until,
  bookingStatus: status,
  page,
  rowsPerPage,
  isLoading,
  error
} = useAdminGetBookingsQuery()

// The query keeps its last page of rows when a request fails, so a blank list cannot tell stale
// data from no data — the failure is the fact the page shows.
const failed = computed(() => error.value !== null)
const errorMessage = computed(
  () => (error.value as Error | null)?.message ?? undefined
)
const periodLine = computed(
  () =>
    `${lang.value.booking.from} ${from.value} ${lang.value.booking.until} ${until.value}`
)

// The defaults live in the query; clearing a filter puts back what the page opened with.
const clearFilters = () => {
  customerId.value = null
  status.value = BOOKING_STATUS.PENDING
  const now = new Date()
  from.value = dateUtil
    .subtractFromDate(now, { years: 2 })
    .toISOString()
    .slice(0, 10)
  until.value = dateUtil.addToDate(now, { years: 1 }).toISOString().slice(0, 10)
  page.value = 1
}

const {
  email,
  type: emailType,
  id: emailId,
  refetch: refetchEmail
} = useAdminGetBookingEmailQuery()

const {
  bookingService,
  refetch: refetchBookingService,
  id: bookingServiceId
} = useEmployeeGetBookingServiceQuery()

const {
  customers: filteredCustomers,
  searchPhrase: customerSearchPhrase,
  customerIds
} = useEmployeeSearchCustomersQuery()

const { mutateAsync: updateBookingServiceMutation } =
  useAdminUpdateBookingServiceMutation()

const { mutateAsync: settleBookingCancellationMutation } =
  useAdminBookingSettleCancellationMutation()

const { mutateAsync: approveBookingMutation } = useAdminApproveBookingMutation()
const { mutateAsync: rejectBookingMutation } = useAdminRejectBookingMutation()
const { mutateAsync: replyBookingMutation } = useAdminReplyBookingMutation()
const { mutateAsync: standbyBookingMutation } = useAdminStandbyBookingMutation()

const { mutateAsync: updateBookingInvoiceMutation } =
  useEmployeeUpdateBookingInvoiceMutation()

const total = computed(() => data.value?.at(0)?.total || 0)

const bookingsData = computed(() =>
  data?.value?.filter(
    (booking) => !handledBookingIds.value.includes(booking.id)
  )
)

const replyBookingId = ref<number>()
const replyType = ref<'approve' | 'reject' | 'reply' | 'standby'>()
const editorDialogRef = ref<typeof ResponsiveDialog>()
const replyEmailBody = ref('')
const replyEmailSubject = ref('')
const handledBookingIds = ref<number[]>([])
const skipDownPayment = ref(false)

const openEditor = () => {
  editorDialogRef.value?.functions.open()
}

const submit: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = async ({ done }) => {
  if (replyType.value && replyBookingId.value) {
    try {
      switch (replyType.value) {
        case 'approve':
          await approveBookingMutation({
            id: replyBookingId.value,
            emailText: replyEmailBody.value,
            emailSubject: replyEmailSubject.value,
            skipDownPayment: skipDownPayment.value
          })
          break
        case 'reject':
          await rejectBookingMutation({
            id: replyBookingId.value,
            emailText: replyEmailBody.value,
            emailSubject: replyEmailSubject.value
          })
          break
        case 'reply':
          await replyBookingMutation({
            id: replyBookingId.value,
            emailText: replyEmailBody.value,
            emailSubject: replyEmailSubject.value
          })
          break
        case 'standby':
          await standbyBookingMutation({
            id: replyBookingId.value,
            emailText: replyEmailBody.value,
            emailSubject: replyEmailSubject.value
          })
          break
        default:
          break
      }

      if (replyBookingId.value && replyType.value !== 'reply') {
        handledBookingIds.value.push(replyBookingId.value)
        replyType.value = undefined
        replyBookingId.value = undefined
      }
      done(true)
    } catch (e) {
      done(false)
    }
  }
}

const getBookingEmail = async ({
  id,
  type
}: {
  id: number
  type: REPLY_TYPES[number]
}) => {
  emailType.value = type
  emailId.value = id
  await refetchEmail()
  return {
    subject: email.value?.subject,
    body: email.value?.body
  }
}

const approve: InstanceType<
  typeof BookingItem
>['$props']['onApprove'] = async ({ data, done }) => {
  const { subject, body } = await getBookingEmail({
    type: 'approve',
    id: data.id!
  })
  if (body && subject) {
    replyType.value = 'approve'
    replyEmailBody.value = body
    replyEmailSubject.value = subject
    replyBookingId.value = data.id
    openEditor()
  }
}

const reject: InstanceType<typeof BookingItem>['$props']['onReject'] = async ({
  data,
  done
}) => {
  if (data.id) {
    const { subject, body } = await getBookingEmail({
      type: 'reject',
      id: data.id
    })
    replyType.value = 'reject'
    replyEmailBody.value = body
    replyEmailSubject.value = subject
    replyBookingId.value = data.id
    openEditor()
  }
}

const standby: InstanceType<
  typeof BookingItem
>['$props']['onStandby'] = async ({ data, done }) => {
  if (data.id) {
    const { subject, body } = await getBookingEmail({
      type: 'standby',
      id: data.id
    })
    replyType.value = 'standby'
    replyEmailBody.value = body
    replyEmailSubject.value = subject
    replyBookingId.value = data.id
    openEditor()
  }
}
const reply: InstanceType<typeof BookingItem>['$props']['onReply'] = async ({
  data,
  done
}) => {
  if (data.id) {
    const { subject, body } = await getBookingEmail({
      type: 'reply',
      id: data.id
    })
    replyType.value = 'reply'
    replyEmailBody.value = body
    replyEmailSubject.value = subject
    replyBookingId.value = data.id
    openEditor()
  }
}

const updateBookingServiceDialogRef = ref<typeof ResponsiveDialog>()
const updateBookingServiceFormRef = ref<typeof BookingServiceForm>()
const openUpdateBookingServiceDialog: InstanceType<
  typeof BookingExpansionItem
>['$props']['onUpdateBookingService'] = async ({ data, done }) => {
  if (data.id) {
    bookingServiceId.value = data.id
    await refetchBookingService()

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
    await executeBookings()
    if (done) done(true)
  } catch (e) {
    if (done) done(false)
  }
}

const openCustomer: OpenCustomerHandler = ({ id }) =>
  router.push(`/employee/customers/${id}`)

const settleCancelation: InstanceType<
  typeof BookingItem
>['$props']['onSettleCancelation'] = async ({ data, done }) => {
  if (data.id) {
    $q.dialog({
      message: `${lang.value.booking.messages.settleCancelation}<br />
      ${data.pets?.map((pet) => pet.name).join(', ')}<br />
      ${data.startDate} ${data.startTime.name} - ${data.endDate} ${
        data.endTime.name
      }`,
      html: true
    }).onOk(async () => {
      try {
        await settleBookingCancellationMutation({ id: data.id })
        handledBookingIds.value.push(data.id)
        if (done) done(true)
      } catch (e) {
        if (done) done(false)
      }
    })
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
      await executeBookings()
    } catch (e) {
      done(false)
    }
  }
}
const onFilterCustomers: InstanceType<
  typeof CustomerSelect
>['$props']['onFilter'] = async ({ searchPhrase, ids, done }) => {
  customerSearchPhrase.value = searchPhrase
  customerIds.value = ids
}

function capitalizeFirstLetter(string: string) {
  return string.charAt(0).toUpperCase() + string.slice(1)
}

onMounted(async () => {
  await executeBookings()
})
</script>
