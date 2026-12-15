<template>
  <!-- The invoiced bookings. It was a padded page whose search button floated above a table
       carrying its own title: a failed request and an empty filter both rendered as nothing. The
       table is a band's body now, with the invoice totals as its summary row. -->
  <q-page class="q-page--flush">
    <page-header :title="lang.booking.title" :context="lang.financial.title">
      <template #filters>
        <q-btn icon="i-mdi-search" flat dense :aria-label="lang.search">
          <q-menu class="q-pa-sm">
            <customer-select
              v-model="customerId"
              clearable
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

    <page-state
      v-if="failed"
      state="error"
      :error="errorMessage"
      @retry="executeBookings"
    />
    <page-state v-else-if="isLoading" state="loading" :rows="6" />
    <page-state
      v-else-if="!data?.length"
      state="empty"
      @clear-filters="clearFilters"
    />

    <section-band
      v-else
      :title="lang.booking.title"
      :count="pagination.rowsNumber"
    >
      <q-table
        v-model:pagination="pagination"
        flat
        :rows="data"
        :columns="columns"
        row-key="id"
        @request="onRequest"
        @row-click="(_evt, row) => openBooking(row)"
      >
        <!-- A list of other people's money is a list you act on: every row opens the booking it
             states, and the last cell says so with the one word for the consequence. -->
        <template #body-cell-open="cell">
          <q-td :props="cell" class="text-right">
            <q-btn
              flat
              dense
              no-caps
              data-testid="open-booking"
              :label="lang.open"
              :to="`/employee/bookings/${cell.row.id}`"
              @click.stop
            />
          </q-td>
        </template>
        <template #bottom-row>
          <q-tr>
            <q-td colspan="3" class="text-right">
              {{ lang.financial.total }}:
            </q-td>
            <q-td class="text-right">
              {{
                formatPrice({
                  currency: 'EUR',
                  value: totalAmountPaid['EUR'],
                  locale: $q.lang.isoName
                })
              }}
            </q-td>
            <q-td class="text-right">
              {{
                formatPrice({
                  currency: 'EUR',
                  value: totalAmountRefunded['EUR'],
                  locale: $q.lang.isoName
                })
              }}
            </q-td>
            <q-td class="text-right">
              {{
                formatPrice({
                  currency: 'EUR',
                  value: totalAmountDue['EUR'],
                  locale: $q.lang.isoName
                })
              }}
            </q-td>
          </q-tr>
        </template>
      </q-table>
    </section-band>
  </q-page>
</template>

<script lang="ts">
export default {
  name: 'AdminBookingsPage'
}
</script>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { date as dateUtil } from 'quasar'
import { useLang } from '../../../lang/index.js'
import PageHeader from '../../../components/shell/PageHeader.vue'
import PageState from '../../../components/States/PageState.vue'
import SectionBand from '../../../components/shell/SectionBand.vue'
import type { Booking } from '@petboarding/api/zod'
import { DateInput } from '@simsustech/quasar-components/form'
import CustomerSelect from '../../../components/employee/CustomerSelect.vue'
import { QTable, type QTableColumn, useQuasar } from 'quasar'
import { useRouter } from 'vue-router'
import { useAdminFinancialGetBookingsQuery } from 'src/queries/admin/financial.js'
import { useEmployeeSearchCustomersQuery } from 'src/queries/employee/customer.js'

const $q = useQuasar()
const lang = useLang()
const router = useRouter()

/** The row's own booking: the page states what it is owed, the booking states why. */
const openBooking = (row: { id: number }) => {
  router.push(`/employee/bookings/${row.id}`)
}

const {
  bookings: data,
  refetch: executeBookings,
  customerId,
  from,
  until,
  page,
  rowsPerPage,
  sortBy,
  descending,
  isLoading,
  error
} = useAdminFinancialGetBookingsQuery()

// A failed request keeps the last rows of the table on screen; the failure is what the page says.
const failed = computed(() => error.value !== null)
const errorMessage = computed(
  () => (error.value as Error | null)?.message ?? undefined
)

// The range lives in the query; clearing a filter puts back what the page opened with.
const clearFilters = () => {
  customerId.value = undefined
  const now = new Date()
  from.value = dateUtil
    .subtractFromDate(now, { years: 2 })
    .toISOString()
    .slice(0, 10)
  until.value = dateUtil.addToDate(now, { years: 1 }).toISOString().slice(0, 10)
  page.value = 1
}

const pagination = computed({
  // getter
  get() {
    return {
      sortBy: sortBy.value,
      descending: descending.value,
      page: page.value,
      rowsPerPage: rowsPerPage.value,
      rowsNumber: data.value?.at(0)?.total || 0
    }
  },
  // setter
  set(newValue) {
    sortBy.value = newValue.sortBy
    descending.value = newValue.descending
    page.value = newValue.page
    rowsPerPage.value = newValue.rowsPerPage
  }
})

const {
  customers: filteredCustomers,
  searchPhrase: customerSearchPhrase,
  customerIds
} = useEmployeeSearchCustomersQuery()

const onFilterCustomers: InstanceType<
  typeof CustomerSelect
>['$props']['onFilter'] = async ({ searchPhrase, ids, done }) => {
  customerSearchPhrase.value = searchPhrase
  customerIds.value = ids
  if (done) done()
}

function capitalizeFirstLetter(string: string) {
  return string.charAt(0).toUpperCase() + string.slice(1)
}

const columns: QTableColumn[] = [
  {
    name: 'customer',
    label: lang.value.customer.customer,
    field: (row) => row.customer,
    format: (val) => [val.firstName, val.lastName].join(' ')
  },
  {
    name: 'startDate',
    label: lang.value.booking.fields.startDate,
    field: (row) => row.startDate,
    format: (val) => `${val}`,
    sortable: true
  },
  {
    name: 'endDate',
    label: lang.value.booking.fields.endDate,
    field: (row) => row.endDate,
    format: (val) => `${val}`,
    sortable: true
  },
  {
    name: 'amountPaid',
    label: lang.value.financial.payment.amountPaid,
    field: (row) => row.invoice,
    // A booking without an invoice is a row here too (it just has no money yet), and
    // `val` is `row.invoice`: reading `val.currency` on `null` took the whole page down.
    format: (val) =>
      val
        ? formatPrice({
            currency: val.currency,
            value: val.amountPaid,
            locale: $q.lang.isoName
          })
        : '-'
  },
  {
    name: 'amountRefunded',
    label: lang.value.financial.payment.amountRefunded,
    field: (row) => row.invoice,
    // A booking without an invoice is a row here too (it just has no money yet), and
    // `val` is `row.invoice`: reading `val.currency` on `null` took the whole page down.
    format: (val) =>
      val
        ? formatPrice({
            currency: val.currency,
            value: val.amountRefunded,
            locale: $q.lang.isoName
          })
        : '-'
  },
  {
    name: 'open',
    label: '',
    field: (row) => row.id,
    align: 'right'
  },
  {
    name: 'amountDue',
    label: lang.value.financial.payment.amountDue,
    field: (row) => row.invoice,
    // A booking without an invoice is a row here too (it just has no money yet), and
    // `val` is `row.invoice`: reading `val.currency` on `null` took the whole page down.
    format: (val) =>
      val
        ? formatPrice({
            currency: val.currency,
            value: val.amountDue,
            locale: $q.lang.isoName
          })
        : '-'
  }
]

const currencies = ['EUR']

const totalAmountPaid = computed(() =>
  currencies.reduce(
    (currenciesObj, currency) => {
      currenciesObj[currency] =
        data.value?.reduce((acc, cur: Booking) => {
          if (cur.invoice?.currency === currency)
            acc += cur.invoice.amountPaid || 0
          return acc
        }, 0) || 0
      return currenciesObj
    },
    {} as Record<string, number>
  )
)

const totalAmountRefunded = computed(() =>
  currencies.reduce(
    (currenciesObj, currency) => {
      currenciesObj[currency] =
        data.value?.reduce((acc, cur: Booking) => {
          if (cur.invoice?.currency === currency)
            acc += cur.invoice.amountRefunded || 0
          return acc
        }, 0) || 0
      return currenciesObj
    },
    {} as Record<string, number>
  )
)

const totalAmountDue = computed(() =>
  currencies.reduce(
    (currenciesObj, currency) => {
      currenciesObj[currency] =
        data.value?.reduce((acc, cur: Booking) => {
          if (cur.invoice?.currency === currency)
            acc += cur.invoice.amountDue || 0
          return acc
        }, 0) || 0
      return currenciesObj
    },
    {} as Record<string, number>
  )
)

const formatPrice = ({
  currency,
  value,
  locale
}: {
  currency: string
  value: number
  locale: string
}) =>
  Intl.NumberFormat(locale, {
    maximumFractionDigits: 2,
    style: 'currency',
    currency: currency
  }).format(value / 100)

const onRequest: QTable['$props']['onRequest'] = (onRequestProps) => {
  pagination.value = onRequestProps.pagination
  return
}

onMounted(async () => {
  await executeBookings()
})
</script>
