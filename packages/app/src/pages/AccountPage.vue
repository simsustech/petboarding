<template>
  <q-page class="q-page--flush">
    <page-header :title="lang.account.title" />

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
      <section-band :title="lang.account.overview.details">
        <template #actions>
          <q-btn
            v-if="!customer"
            outline
            no-caps
            icon="i-mdi-add"
            data-testid="first-run-details"
            :label="lang.account.overview.addDetails"
            to="/account/customer"
          />
          <router-link v-else class="q-link" to="/account/customer">
            {{ lang.account.overview.editDetails }}
          </router-link>
        </template>
        <div v-if="customer" class="p-3">
          <field-list :fields="detailFields" wide />
        </div>
        <div v-else class="px-3 py-6 text-[13px] text-on-surface-variant">
          {{ lang.account.overview.detailsEmpty }}
        </div>
      </section-band>

      <section-band
        :title="lang.account.overview.pets"
        :count="pets?.length ?? 0"
      >
        <template #actions>
          <q-btn
            v-if="!pets?.length"
            outline
            no-caps
            icon="i-mdi-add"
            data-testid="first-run-pets"
            :label="lang.account.overview.addPet"
            to="/account/pets"
          />
          <router-link v-else class="q-link" to="/account/pets">
            {{ lang.account.overview.managePets }}
          </router-link>
        </template>
        <ul
          v-if="pets?.length"
          class="divide-y divide-[var(--q-outline-variant)]"
        >
          <li
            v-for="pet in pets"
            :key="pet.id"
            class="flex items-center gap-3 px-3 py-[0.55rem] min-w-0"
          >
            <q-icon name="i-mdi-paw" size="16px" class="shrink-0" />
            <span class="min-w-0 truncate text-[13px]">{{ pet.name }}</span>
            <span
              class="min-w-0 truncate text-[12px] text-[var(--q-on-surface-variant)]"
            >
              {{ pet.breed || '-' }}
            </span>
          </li>
        </ul>
        <div v-else class="px-3 py-6 text-[13px] text-on-surface-variant">
          {{ lang.account.overview.petsEmpty }}
        </div>
      </section-band>

      <section-band
        :title="lang.account.overview.nextStay"
        :count="upcoming?.length ?? 0"
      >
        <template #actions>
          <q-btn
            v-if="!upcoming?.length"
            outline
            no-caps
            icon="i-mdi-add"
            data-testid="first-run-bookings"
            :label="lang.account.overview.bookStay"
            to="/account/bookings"
          />
          <router-link v-else class="q-link" to="/account/bookings">
            {{ lang.account.overview.allBookings }}
          </router-link>
        </template>
        <template v-if="nextStay">
          <div
            class="flex flex-wrap items-baseline gap-x-3 gap-y-1 px-3 py-[0.55rem]"
          >
            <span class="text-[13px]">
              {{ lang.account.overview.staysFrom }}
              <span class="font-mono">{{ stayStart }}</span>
              {{ lang.account.overview.staysUntil }}
              <span class="font-mono">{{ stayEnd }}</span>
            </span>
            <q-chip
              dense
              square
              :class="statusChipClass(nextStay.status?.status)"
              :label="statusLabel(nextStay.status?.status)"
            />
          </div>
        </template>
        <div v-else class="px-3 py-6 text-[13px] text-on-surface-variant">
          {{ lang.account.overview.noStay }}
        </div>
      </section-band>

      <section-band
        :title="lang.account.overview.contactPeople"
        :count="contactPeople?.length ?? 0"
      >
        <template #actions>
          <q-btn
            v-if="!contactPeople?.length"
            outline
            no-caps
            icon="i-mdi-add"
            data-testid="first-run-contact-people"
            :label="lang.contactPerson.addTitle"
            to="/account/contactpeople"
          />
          <router-link v-else class="q-link" to="/account/contactpeople">
            {{ lang.account.overview.manageContactPeople }}
          </router-link>
        </template>
        <ul
          v-if="contactPeople?.length"
          class="divide-y divide-[var(--q-outline-variant)]"
        >
          <li
            v-for="person in contactPeople"
            :key="person.id"
            class="flex items-center gap-3 px-3 py-[0.55rem] min-w-0"
          >
            <q-icon
              name="i-mdi-account-supervisor-outline"
              size="16px"
              class="shrink-0"
            />
            <span class="min-w-0 truncate text-[13px]">
              {{ person.firstName }} {{ person.lastName }}
            </span>
            <span
              class="min-w-0 truncate text-[12px] text-[var(--q-on-surface-variant)]"
            >
              {{ person.telephoneNumber }}
            </span>
          </li>
        </ul>
        <div v-else class="px-3 py-6 text-[13px] text-on-surface-variant">
          {{ lang.account.overview.contactPeopleEmpty }}
        </div>
      </section-band>

      <section-band
        :title="lang.account.overview.daycare"
        :count="daycareDates?.length ?? 0"
      >
        <template #actions>
          <q-btn
            v-if="!daycareDates?.length"
            outline
            no-caps
            icon="i-mdi-add"
            data-testid="first-run-daycare"
            :label="lang.account.overview.addDaycare"
            to="/account/daycare"
          />
          <router-link v-else class="q-link" to="/account/daycare">
            {{ lang.account.overview.manageDaycare }}
          </router-link>
        </template>
        <div
          v-if="nextDaycareDate"
          class="flex items-center gap-3 px-3 py-[0.55rem] text-[13px]"
        >
          <q-icon name="i-mdi-dog-side" size="16px" class="shrink-0" />
          <span>{{ lang.account.overview.nextDaycare }}</span>
          <span class="font-mono">{{ formatted(nextDaycareDate.date) }}</span>
        </div>
        <div v-else class="px-3 py-6 text-[13px] text-on-surface-variant">
          {{ lang.account.overview.noDaycare }}
        </div>
      </section-band>
    </template>
  </q-page>
</template>

<script lang="ts">
export default {
  name: 'AccountPage'
}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import PageHeader from '../components/shell/PageHeader.vue'
import SectionBand from '../components/shell/SectionBand.vue'
import FieldList from '../components/shell/FieldList.vue'
import PageState from '../components/States/PageState.vue'
import { useLang } from '../lang/index.js'
import { formatDate } from '../tools.js'
import { useAccountGetCustomerQuery } from 'src/queries/account/customer.js'
import { useAccountGetPetsQuery } from 'src/queries/account/pet.js'
import { useAccountGetBookingsQuery } from 'src/queries/account/booking.js'
import { useAccountGetDaycareDatesQuery } from 'src/queries/account/daycare.js'
import { useAccountGetContactPeopleQuery } from 'src/queries/account/contactperson.js'

const lang = useLang()

const {
  customer,
  refetch: refetchCustomer,
  status: customerStatus,
  error: customerError
} = useAccountGetCustomerQuery()
const {
  pets,
  refetch: refetchPets,
  status: petsStatus,
  error: petsError
} = useAccountGetPetsQuery()
const {
  bookings,
  refetch: refetchBookings,
  status: bookingsStatus,
  error: bookingsError
} = useAccountGetBookingsQuery()
const {
  daycareDates,
  refetch: refetchDaycareDates,
  status: daycareDatesStatus,
  error: daycareDatesError
} = useAccountGetDaycareDatesQuery()

const {
  contactPeople,
  refetch: refetchContactPeople,
  status: contactPeopleStatus,
  error: contactPeopleError
} = useAccountGetContactPeopleQuery()

const oneOf = computed(() =>
  [
    { status: customerStatus.value, error: customerError.value },
    { status: petsStatus.value, error: petsError.value },
    { status: bookingsStatus.value, error: bookingsError.value },
    { status: daycareDatesStatus.value, error: daycareDatesError.value },
    { status: contactPeopleStatus.value, error: contactPeopleError.value }
  ].find((entry) => entry.status === 'error')
)
const failed = computed(() => Boolean(oneOf.value))
const errorMessage = computed(() => String(oneOf.value?.error ?? ''))
const pending = computed(
  () =>
    customerStatus.value === 'pending' ||
    petsStatus.value === 'pending' ||
    bookingsStatus.value === 'pending' ||
    daycareDatesStatus.value === 'pending' ||
    contactPeopleStatus.value === 'pending'
)
const retry = () => {
  refetchCustomer()
  refetchPets()
  refetchBookings()
  refetchDaycareDates()
  refetchContactPeople()
}

const formatted = (date: string | null | undefined) =>
  formatDate(date ?? null, { day: 'numeric', month: 'short', year: 'numeric' })

const detailFields = computed(() => [
  {
    label: lang.value.account.fields.name,
    value: [customer.value?.firstName, customer.value?.lastName]
      .filter(Boolean)
      .join(' ')
  },
  {
    label: lang.value.account.overview.telephone,
    value: customer.value?.telephoneNumber
  },
  { label: lang.value.customer.fields.address, value: customer.value?.address },
  { label: lang.value.customer.fields.city, value: customer.value?.city }
])

/** What is still to come: approved, pending or awaiting down payment, and not already over. */
const upcoming = computed(() => {
  const today = new Date().toISOString().slice(0, 10)
  return (bookings.value ?? [])
    .filter(
      (booking) =>
        booking.status?.status === 'approved' ||
        booking.status?.status === 'pending' ||
        booking.status?.status === 'awaitingdownpayment'
    )
    .filter((booking) => booking.endDate >= today)
    .sort((a, b) => (a.startDate < b.startDate ? -1 : 1))
})

const nextStay = computed(() => upcoming.value[0])
const stayStart = computed(() => formatted(nextStay.value?.startDate))
const stayEnd = computed(() => formatted(nextStay.value?.endDate))

const statusLabel = (status: string | undefined) =>
  status
    ? ((lang.value.booking.status as Record<string, string>)[status] ?? status)
    : '-'

/** The chip colour comes from the status tokens, the same pair the desk's rows use. */
const statusChipClass = (status: string | undefined) =>
  status ? `bg-status-${status} text-on-surface` : ''

const nextDaycareDate = computed(() => {
  const today = new Date().toISOString().slice(0, 10)
  return (daycareDates.value ?? [])
    .filter((entry) => (entry.date ?? '') >= today)
    .sort((a, b) => ((a.date ?? '') < (b.date ?? '') ? -1 : 1))[0]
})
</script>
