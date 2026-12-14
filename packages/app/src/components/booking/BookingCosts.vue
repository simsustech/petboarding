<template>
  <div>
    <invoice-line-item
      v-for="(line, index) in modelValue.lines"
      :key="`line-${index}`"
      :model-value="line"
      :locale="locale"
      :currency="currency"
      disable
    />

    <!-- The summary is the part an administrator reads to answer "what does this stay cost, and
         what is still owed": the lines above are the working, this is the answer. -->
    <q-item class="booking-costs-summary">
      <q-item-section>
        <q-item-label caption>{{ lang.booking.costs.subtotal }}</q-item-label>
      </q-item-section>
      <q-item-section side>
        <price :model-value="taxed.subtotal" :currency="currency" />
      </q-item-section>
    </q-item>

    <q-item
      v-for="(row, index) in taxRows"
      :key="`tax-${index}`"
      data-testid="tax-row"
    >
      <q-item-section>
        <q-item-label caption
          >{{ lang.booking.costs.vat }} {{ row.rate }}%</q-item-label
        >
      </q-item-section>
      <q-item-section side>
        <price :model-value="row.amount" :currency="currency" />
      </q-item-section>
    </q-item>

    <q-item data-testid="total-row">
      <q-item-section>
        <q-item-label>{{ lang.booking.costs.total }}</q-item-label>
      </q-item-section>
      <q-item-section side>
        <price
          :model-value="modelValue.totalIncludingTax ?? null"
          :currency="currency"
        />
      </q-item-section>
    </q-item>

    <q-item
      v-if="modelValue.requiredDownPaymentAmount"
      data-testid="deposit-row"
    >
      <q-item-section>
        <q-item-label caption>{{
          lang.booking.costs.downPayment
        }}</q-item-label>
      </q-item-section>
      <q-item-section side>
        <price
          :model-value="modelValue.requiredDownPaymentAmount"
          :currency="currency"
        />
      </q-item-section>
    </q-item>

    <q-item v-if="paid" data-testid="paid-row">
      <q-item-section>
        <q-item-label caption>{{ lang.booking.costs.paid }}</q-item-label>
      </q-item-section>
      <q-item-section side>
        <price :model-value="paid" :currency="currency" />
      </q-item-section>
    </q-item>

    <q-item-label header>
      {{ lang.pricesSubjectToChange }}
    </q-item-label>
  </div>
</template>

<script lang="ts">
export default {
  name: 'BookingCosts'
}
</script>

<script setup lang="ts">
import { BookingCosts } from '@petboarding/api'
import { InvoiceLineItem } from '@modular-api/quasar-components/checkout'
import { computed, toRefs } from 'vue'
import { useLang } from '../../lang/index.js'
import { useConfiguration } from '../../configuration.js'
import Price from '../Price.vue'

/**
 * A stay's costs, read as a panel rather than a list of lines: the lines state what is charged,
 * the summary states subtotal, the tax per rate, the total and — when the booking has one — the
 * down payment and what has been paid. Currency and locale come from the deployment
 * (`EUR` was hardcoded here, so a `USD` shop printed euros).
 */
export interface Props {
  modelValue: BookingCosts
  /** Paid so far, when the booking's invoice is known; `undefined` is "not known", not zero. */
  amountPaid?: number | null
  currency?: 'EUR' | 'USD'
}
const props = defineProps<Props>()
const { modelValue, amountPaid, currency: propCurrency } = toRefs(props)

const lang = useLang()
const configuration = useConfiguration()

const currency = computed(
  () => propCurrency.value ?? configuration.value.CURRENCY ?? 'EUR'
)
const locale = computed(() => configuration.value.LANG)
const paid = computed(() =>
  amountPaid.value === undefined ||
  amountPaid.value === null ||
  amountPaid.value <= 0
    ? undefined
    : amountPaid.value
)

/** `totalExcludingTax` is the base; the tax rows are whatever was charged per rate. */
const taxed = computed(() => ({
  subtotal: modelValue.value.totalExcludingTax ?? null
}))

const taxRows = computed(() =>
  (modelValue.value.taxSummary ?? []).map((row) => ({
    rate: row.taxRate,
    amount: row.tax
  }))
)
</script>
