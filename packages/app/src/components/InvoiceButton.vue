<template>
  <q-btn
    class="min-h-44px min-w-44px q-pa-none"
    :href="url"
    target="_blank"
    outline
    :rounded="false"
    :class="stateClass"
    :aria-label="label"
    data-testid="invoice-button"
  >
    <div class="column items-center">
      <q-icon :name="stateIcon" :class="stateClass" size="md" />
      <span
        class="text-[12px] text-[var(--q-on-surface-variant)]"
        data-testid="invoice-amount"
      >
        {{ dueText }}
      </span>
    </div>
    <q-tooltip>{{ label }}</q-tooltip>
  </q-btn>
</template>

<script setup lang="ts">
import { computed, toRefs } from 'vue'
import { useQuasar } from 'quasar'
import { useLang } from '../lang/index.js'
import { type Invoice } from '@modular-api/fastify-checkout/types'
import { useConfiguration } from '../configuration.js'

/**
 * One invoice control, and its state is the money: a paid invoice is green and says so, an open
 * one names what is still due, a refund (a negative balance) is the exception the shop has to
 * look at. Before this, the icon drew a check and an exclamation stacked on top of each other
 * behind inline `position: absolute` styles and its colour read `amountDue`, which never arrived
 * through the admin proxy — so every invoice looked unknown.
 */
interface Props {
  modelValue: Invoice
}
const props = defineProps<Props>()

const { modelValue } = toRefs(props)
const lang = useLang()
const configuration = useConfiguration()
const $q = useQuasar()

const url = computed(
  () =>
    `https://${configuration.INTEGRATIONS?.slimfact?.host}/invoice/${modelValue.value.uuid}`
)

/** `undefined` means "the invoice carried no balance" — a quiet state, not a paid one. */
const status = computed<'paid' | 'open' | 'refund' | 'unknown'>(() => {
  const due = modelValue.value.amountDue
  if (due === undefined || due === null) return 'unknown'
  if (due < 0) return 'refund'
  if (due === 0) return 'paid'
  return 'open'
})

const stateClass = computed(
  () =>
    ({
      paid: 'text-green',
      open: 'text-orange',
      refund: 'text-icon-rejected',
      unknown: 'text-gray'
    })[status.value]
)

const stateIcon = computed(
  () =>
    ({
      paid: 'i-mdi-check-circle-outline',
      open: 'i-mdi-clock-outline',
      refund: 'i-mdi-exclamation',
      unknown: 'i-mdi-invoice-text'
    })[status.value]
)

const money = (value: number) =>
  new Intl.NumberFormat($q.lang.isoName || 'en-US', {
    style: 'currency',
    currency: modelValue.value.currency || configuration.CURRENCY
  }).format(value / 100)

const dueText = computed(() => {
  switch (status.value) {
    case 'paid':
      return lang.value.booking.messages.invoicePaid
    case 'open':
      return lang.value.booking.messages.invoiceOpen(
        money(modelValue.value.amountDue ?? 0)
      )
    case 'refund':
      return lang.value.booking.messages.invoiceRefund(
        money(Math.abs(modelValue.value.amountDue ?? 0))
      )
    default:
      return money(modelValue.value.totalIncludingTax ?? 0)
  }
})

const label = computed(
  () => `${lang.value.booking.messages.openInvoice} — ${dueText.value}`
)
</script>
