<template>
  <q-list>
    <q-item-label header>
      <div class="row items-center justify-between">
        <div class="col'">
          {{ lang.customerDaycareSubscription.title }}
        </div>
        <div class="col-auto">
          <q-toggle
            v-model="showAll"
            :label="lang.customerDaycareSubscription.labels.showAll"
          />
        </div>
      </div>
    </q-item-label>
    <q-item v-if="!filteredCustomerDaycareSubscriptions.length">
      <q-item-section label>
        {{ lang.daycareSubscription.messages.noActiveSubscriptions }}
      </q-item-section>
    </q-item>
    <q-expansion-item
      v-for="(
        customerDaycareSubscription, index
      ) in filteredCustomerDaycareSubscriptions"
      :key="index"
      :class="{
        'bg-surface-container-high text-on-surface-variant':
          !customerDaycareSubscription.isActive
      }"
      :content-inset-level="1"
    >
      <template #header>
        <q-item-section avatar>
          <q-icon
            v-if="subscriptionIcon(customerDaycareSubscription)"
            :name="subscriptionIcon(customerDaycareSubscription)"
            :color="subscriptionIconColor(customerDaycareSubscription)"
            :data-testid="`daycare-subscription-icon-${customerDaycareSubscription.status}`"
            :aria-label="subscriptionIconLabel(customerDaycareSubscription)"
          >
            <q-tooltip>
              {{ subscriptionIconLabel(customerDaycareSubscription) }}
            </q-tooltip>
          </q-icon>
        </q-item-section>
        <q-item-section>
          <q-item-label
            class="text-[12px] font-500 uppercase tracking-[2px] text-[var(--q-on-surface-variant)] row items-center q-gutter-xs"
          >
            <span>
              {{
                `${formatDate(customerDaycareSubscription.effectiveDate)} ${lang.booking.until} ${formatDate(customerDaycareSubscription.expirationDate)}`
              }}
            </span>
            <q-chip
              v-if="isExpired(customerDaycareSubscription)"
              dense
              size="sm"
              class="bg-surface-container-highest text-on-surface-variant"
            >
              {{ lang.customerDaycareSubscription.labels.expired }}
            </q-chip>
          </q-item-label>
          <q-item-label>
            {{ customerDaycareSubscription.daycareSubscription?.description }}
          </q-item-label>
          <q-item-label class="text-[12px] text-[var(--q-on-surface-variant)]">
            {{
              `${customerDaycareSubscription.numberOfDaysUsed} / ${customerDaycareSubscription.daycareSubscription?.numberOfDays}`
            }}
          </q-item-label>
        </q-item-section>
        <q-item-section side>
          <invoice-button
            v-if="customerDaycareSubscription.invoice"
            :model-value="customerDaycareSubscription.invoice"
          />
          <q-btn
            v-else
            flat
            dense
            round
            icon="i-mdi-dots-vertical"
            data-testid="daycare-subscription-more-button"
            :aria-label="
              customerDaycareSubscription.daycareSubscription?.description
                ? `${lang.moreOptions} — ${
                    customerDaycareSubscription.daycareSubscription.description
                  }`
                : lang.moreOptions
            "
          >
            <q-menu>
              <q-list style="min-width: 120px">
                <q-item
                  clickable
                  v-close-popup
                  data-testid="daycare-subscription-edit-button"
                  @click="
                    $emit('update', { data: customerDaycareSubscription })
                  "
                >
                  <q-item-section avatar>
                    <q-icon name="i-mdi-pencil" />
                  </q-item-section>
                  <q-item-section>
                    {{ lang.customerDaycareSubscription.labels.edit }}
                  </q-item-section>
                </q-item>
              </q-list>
            </q-menu>
          </q-btn>
        </q-item-section>
      </template>
      <q-item>
        <q-item-section>
          <q-item-label>
            {{
              customerDaycareSubscription.daycareDates
                ?.map((daycareDate) => formatDate(daycareDate.date))
                .join(', ')
            }}
          </q-item-label>
        </q-item-section>
      </q-item>
    </q-expansion-item>
  </q-list>
</template>

<script lang="ts">
export default {
  name: 'CustomerDaycareSubscriptionsList'
}
</script>

<script setup lang="ts">
import { useLang } from '../../lang/index.js'
import type { CustomerDaycareSubscription } from '@petboarding/api/zod'
import {
  CUSTOMER_DAYCARE_SUBSCRIPTION_ICONS,
  CUSTOMER_DAYCARE_SUBSCRIPTION_ICON_COLORS
} from '../../configuration.js'
import { useQuasar } from 'quasar'
import InvoiceButton from '../InvoiceButton.vue'
import { computed, ref, toRefs } from 'vue'

export interface Props {
  modelValue: CustomerDaycareSubscription[]
}
const props = defineProps<Props>()

const emit = defineEmits<{
  (
    e: 'update',
    {
      data
    }: {
      data: CustomerDaycareSubscription
    }
  ): void
}>()

const { modelValue } = toRefs(props)

const lang = useLang()
const $q = useQuasar()

const dateFormatter = (date: Date, locale: string) =>
  new Intl.DateTimeFormat(locale, {
    dateStyle: 'medium',
    timeZone: 'UTC'
  }).format(date)

const formatDate = (date: string) => {
  return `${dateFormatter(new Date(date), $q.lang.isoName)}`
}

const isExpired = (customerDaycareSubscription: CustomerDaycareSubscription) =>
  customerDaycareSubscription.expirationDate <
  new Date().toISOString().slice(0, 10)

/**
 * The row's glyph and its colour. Every status has a value now: the header used
 * to render a mark for `paid` only, so an unpaid (`open`) or canceled pack read
 * as a row with a hole in it. `undefined` (an unknown status from an older
 * server) renders nothing rather than a wrong mark.
 */
const subscriptionIcon = (
  customerDaycareSubscription: CustomerDaycareSubscription
) =>
  customerDaycareSubscription.status
    ? CUSTOMER_DAYCARE_SUBSCRIPTION_ICONS[customerDaycareSubscription.status]
    : undefined

const subscriptionIconColor = (
  customerDaycareSubscription: CustomerDaycareSubscription
) =>
  customerDaycareSubscription.status
    ? CUSTOMER_DAYCARE_SUBSCRIPTION_ICON_COLORS[
        customerDaycareSubscription.status
      ]
    : undefined

const subscriptionIconLabel = (
  customerDaycareSubscription: CustomerDaycareSubscription
) =>
  customerDaycareSubscription.status
    ? lang.value.customerDaycareSubscription.helpers.status[
        customerDaycareSubscription.status
      ]
    : undefined

const showAll = ref(false)
const filteredCustomerDaycareSubscriptions = computed(() =>
  modelValue.value.filter((customerDaycareSubscription) => {
    if (showAll.value === false) {
      return (
        customerDaycareSubscription.expirationDate &&
        customerDaycareSubscription.expirationDate >
          new Date().toISOString().slice(0, 10) &&
        (customerDaycareSubscription.numberOfDaysRemaining ?? 0) > 0
      )
    }
    return true
  })
)
</script>
