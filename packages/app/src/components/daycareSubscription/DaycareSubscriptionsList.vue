<template>
  <q-list>
    <q-item-label header>
      {{ lang.daycareSubscription.title }}
    </q-item-label>
    <q-item v-for="(daycareSubscription, index) in modelValue" :key="index">
      <q-item-section>
        <q-item-label
          class="text-[12px] font-500 uppercase tracking-[2px] text-[var(--q-on-surface-variant)]"
        >
          {{ daycareSubscription.description }}
        </q-item-label>
        <q-item-label>
          <price
            :model-value="daycareSubscription.listPrice"
            :currency="configuration.CURRENCY"
          />
        </q-item-label>
        <q-item-label class="text-[12px] text-[var(--q-on-surface-variant)]">
          {{
            `${daycareSubscription.numberOfDays} ${lang.daycareSubscription.labels.days.toLowerCase()}`
          }}
          <br />
          {{ formatValidityPeriod(daycareSubscription.validityPeriod) }}
        </q-item-label>
      </q-item-section>
      <q-item-section side>
        <q-btn
          v-if="showEditButton || showDeleteButton"
          icon="i-mdi-more-vert"
          flat
          :aria-label="`${lang.moreOptions} — ${daycareSubscription.description}`"
        >
          <q-menu>
            <q-list>
              <q-item
                v-if="showEditButton"
                v-close-popup
                clickable
                data-testid="edit-button"
                @click="emit('update', { data: daycareSubscription })"
              >
                <q-item-section>
                  <q-item-label>
                    {{ lang.update }}
                  </q-item-label>
                </q-item-section>
              </q-item>
              <q-item
                v-if="showDeleteButton"
                v-close-popup
                clickable
                data-testid="delete-button"
                @click="emit('delete', { data: daycareSubscription })"
              >
                <q-item-section>
                  <q-item-label class="text-red">
                    {{ lang.delete }}
                  </q-item-label>
                </q-item-section>
              </q-item>
            </q-list>
          </q-menu>
        </q-btn>
        <q-btn
          v-if="showPurchaseButton"
          icon="i-mdi-add-shopping-cart"
          :label="lang.customerDaycareSubscription.labels.purchase"
          @click="
            emit('purchase', { data: daycareSubscription, done: () => {} })
          "
        />
      </q-item-section>
    </q-item>
  </q-list>
</template>

<script lang="ts">
export default {
  name: 'DaycareSubscriptionsList'
}
</script>

<script setup lang="ts">
import { useLang } from '../../lang/index.js'
import type { DaycareSubscription } from '@petboarding/api/zod'
import Price from '../Price.vue'
import { useConfiguration } from '../../configuration.js'

export interface Props {
  modelValue: DaycareSubscription[]
  showEditButton?: boolean
  showDeleteButton?: boolean
  showPurchaseButton?: boolean
}
defineProps<Props>()

const emit = defineEmits<{
  (
    e: 'update',
    {
      data,
      done
    }: {
      data: DaycareSubscription
      done?: (success?: boolean) => void
    }
  ): void
  (
    e: 'delete',
    {
      data,
      done
    }: {
      data: DaycareSubscription
      done?: (success?: boolean) => void
    }
  ): void
  (
    e: 'purchase',
    {
      data,
      done
    }: {
      data: DaycareSubscription
      done?: (success?: boolean) => void
    }
  ): void
}>()

const lang = useLang()

const configuration = useConfiguration()

/** `1 Months` → `1 month` (audit: admin-config-daycaresubscriptions.png). */
const unit = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`

const formatValidityPeriod = (
  validityPeriod: DaycareSubscription['validityPeriod']
) => {
  const labels = lang.value.daycareSubscription.labels
  return `${lang.value.customerDaycareSubscription.fields.validityPeriod}:
  ${validityPeriod.years ? unit(validityPeriod.years, labels.year, labels.years) : ''}
  ${validityPeriod.months ? unit(validityPeriod.months, labels.month, labels.months) : ''}
  ${validityPeriod.days ? unit(validityPeriod.days, labels.day, labels.days) : ''}
  `
}
</script>
