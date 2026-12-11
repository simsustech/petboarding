<template>
  <q-stepper ref="stepper" v-model="step" color="primary" animated>
    <q-step :name="1" :title="lang.daycareSubscription.title" :done="step > 1">
      <daycare-subscriptions-list
        :model-value="daycareSubscriptions"
        show-purchase-button
        @purchase="purchaseDaycareSubscription"
      />
    </q-step>

    <q-step
      :name="2"
      :title="lang.customerDaycareSubscription.fields.effectiveDate"
      :done="step > 2"
    >
      <date-input
        v-if="customerDaycareSubscription"
        v-model="customerDaycareSubscription.effectiveDate"
        :label="lang.customerDaycareSubscription.fields.effectiveDate"
        format="DD-MM-YYYY"
        required
        clearable
        class="col-md-6 col-12"
        :date="{
          noUnset: true,
          firstDayOfWeek: '1',
          options: futureDateOptionsFn
        }"
        :icons="{
          event: 'i-mdi-event',
          clear: 'i-mdi-clear'
        }"
      />
    </q-step>

    <q-step
      :name="3"
      :title="lang.customerDaycareSubscription.labels.overview"
      :done="step > 3"
    >
      <q-list>
        <q-item>
          <q-item-section>
            <q-item-label
              class="text-[12px] font-500 uppercase tracking-[2px] text-[var(--q-on-surface-variant)]"
            >
              {{ lang.daycareSubscription.fields.description }}
            </q-item-label>
            <q-item-label>
              {{ daycareSubscription?.description }}
            </q-item-label>
          </q-item-section>
        </q-item>
        <q-item>
          <q-item-section>
            <q-item-label
              class="text-[12px] font-500 uppercase tracking-[2px] text-[var(--q-on-surface-variant)]"
            >
              {{ lang.daycareSubscription.fields.listPrice }}
            </q-item-label>
            <q-item-label>
              <price
                :model-value="daycareSubscription?.listPrice"
                :currency="configuration.CURRENCY"
              />
            </q-item-label>
          </q-item-section>
        </q-item>
        <q-item v-if="customerDaycareSubscription">
          <q-item-section>
            <q-item-label
              class="text-[12px] font-500 uppercase tracking-[2px] text-[var(--q-on-surface-variant)]"
            >
              {{ lang.customerDaycareSubscription.fields.effectiveDate }}
            </q-item-label>
            <q-item-label>
              {{ formatDate(customerDaycareSubscription?.effectiveDate) }}
            </q-item-label>
          </q-item-section>
        </q-item>
      </q-list>
    </q-step>

    <template #navigation>
      <q-stepper-navigation class="text-right">
        <q-btn
          v-if="step !== 1"
          flat
          color="primary"
          :label="lang.previous"
          class="q-ml-sm"
          @click="stepper?.previous()"
        />
        <q-btn
          v-if="step === 2"
          color="primary"
          :label="lang.next"
          @click="stepper?.next()"
        />
        <q-btn
          v-if="step === 3 && customerDaycareSubscription"
          :loading="purchasePending"
          :disable="purchasePending"
          data-testid="purchase-daycare-subscription-button"
          color="primary"
          :label="lang.customerDaycareSubscription.labels.purchase"
          @click="
            emit('purchaseCustomerDaycareSubscription', {
              data: customerDaycareSubscription
            })
          "
        />
      </q-stepper-navigation>
    </template>
  </q-stepper>
</template>

<script setup lang="ts">
import { ref, computed, toRefs } from 'vue'
import type {
  DaycareSubscription,
  CustomerDaycareSubscription
} from '@petboarding/api/zod'
import { useLang } from '../../lang/index.js'
import { QStepper } from 'quasar'
import DaycareSubscriptionsList from './DaycareSubscriptionsList.vue'
import { DateInput } from '@simsustech/quasar-components/form'
import Price from '../Price.vue'
import { useConfiguration } from '../../configuration.js'
import { useQuasar, date as dateUtil } from 'quasar'

interface Props {
  daycareSubscriptions: DaycareSubscription[]
  purchasePending?: boolean
}

const props = withDefaults(defineProps<Props>(), {
  purchasePending: false
})
const lang = useLang()
const configuration = useConfiguration()
const $q = useQuasar()

const emit = defineEmits<{
  (
    e: 'purchaseCustomerDaycareSubscription',
    {
      data,
      done
    }: {
      data: CustomerDaycareSubscription
      done: (success?: boolean) => void
    }
  ): void
}>()

const step = ref<number>(1)
const stepper = ref<QStepper>()

const { daycareSubscriptions, purchasePending } = toRefs(props)
const daycareSubscription = computed(() =>
  daycareSubscriptions.value.find(
    (val) => val.id === customerDaycareSubscription.value?.daycareSubscriptionId
  )
)
const customerDaycareSubscription = ref<CustomerDaycareSubscription>()
const purchaseDaycareSubscription: InstanceType<
  typeof DaycareSubscriptionsList
>['$props']['onPurchase'] = ({ data, done }) => {
  if (data.id) {
    customerDaycareSubscription.value = {
      daycareSubscriptionId: data.id,
      effectiveDate: new Date().toISOString().slice(0, 10)
    }
    if (done) {
      done()
    }
    stepper.value?.next()
  }
}

const dateFormatter = (date: Date, locale: string) =>
  new Intl.DateTimeFormat(locale, {
    dateStyle: 'long',
    timeZone: 'UTC'
  }).format(date)
const formatDate = (date: string | null) => {
  if (date) return dateFormatter(new Date(date), $q.lang.isoName)
  return '-'
}

const futureDateOptionsFn = (date: string) => {
  return (
    date >= dateUtil.formatDate(new Date(), 'YYYY/MM/DD') &&
    date <
      dateUtil.formatDate(
        dateUtil.addToDate(new Date(), {
          months: 3
        }),
        'YYYY/MM/DD'
      )
  )
}
</script>
