<template>
  <q-list>
    <q-item-label header>
      {{ lang.period.title }}
    </q-item-label>
    <q-item v-for="period in modelValue" :key="period.id">
      <q-item-section avatar>
        <q-icon name="i-mdi-block" color="icon-rejected"></q-icon
      ></q-item-section>
      <q-item-section>
        <q-item-label
          class="text-[12px] font-500 uppercase tracking-[2px] text-[var(--q-on-surface-variant)]"
        >
          {{ lang.period.type[period.type] }}
        </q-item-label>
        <q-item-label>
          {{
            `${formatDate(period.startDate)} - ${formatDate(period.endDate)}`
          }}
        </q-item-label>
        <q-item-label class="text-[12px] text-[var(--q-on-surface-variant)]">
          {{ period.comments }}
        </q-item-label>
      </q-item-section>
      <q-item-section side>
        <q-btn
          v-if="showEditButton || showDeleteButton"
          icon="i-mdi-more-vert"
          flat
          :aria-label="`${lang.moreOptions} — ${formatDate(period.startDate)} - ${formatDate(period.endDate)}`"
        >
          <q-menu>
            <q-list>
              <q-item
                v-if="showEditButton"
                v-close-popup
                clickable
                data-testid="edit-button"
                @click="emit('update', { data: period })"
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
                @click="emit('delete', { data: period })"
              >
                <q-item-section>
                  <q-item-label class="text-icon-rejected">
                    {{ lang.delete }}
                  </q-item-label>
                </q-item-section>
              </q-item>
            </q-list>
          </q-menu>
        </q-btn>
      </q-item-section>
    </q-item>
  </q-list>
</template>

<script lang="ts">
export default {
  name: 'PeriodsList'
}
</script>

<script setup lang="ts">
import { ref } from 'vue'
import { useLang } from '../../lang/index.js'
import { useQuasar } from 'quasar'
import { PERIOD_TYPE } from '@petboarding/tools/constants'
export interface Period {
  startDate: string
  endDate: string
  type: PERIOD_TYPE
  comments: string
}

export interface Props {
  modelValue: Period[]
  showEditButton?: boolean
  showDeleteButton?: boolean
}
defineProps<Props>()

const emit = defineEmits<{
  (
    e: 'update',
    {
      data,
      done
    }: {
      data: Period
      done?: (success?: boolean) => void
    }
  ): void
  (
    e: 'delete',
    {
      data,
      done
    }: {
      data: Period
      done?: (success?: boolean) => void
    }
  ): void
}>()

const lang = useLang()
const $q = useQuasar()

const dateFormatter = (date: Date, locale: string) =>
  new Intl.DateTimeFormat(locale, {
    dateStyle: 'long',
    timeZone: 'UTC'
  }).format(date)
const formatDate = (date: string | null) => {
  if (date) return dateFormatter(new Date(date), $q.lang.isoName)
  return '-'
}

const variables = ref({
  // header: lang.value.some.nested.prop
})
const functions = ref({
  // submit
})
defineExpose({
  variables,
  functions
})
</script>
