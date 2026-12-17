<template>
  <q-item>
    <q-item-section>
      <q-item-label overline>
        {{ lang.booking.status[modelValue.status] }}
      </q-item-label>
      <!-- The history row used to be one nowrap label holding the dates, the day
           count, the pets and the comment, joined by dashes: at a phone width the
           label was ellipsized and every fact after the dates disappeared. Each
           fact gets its own line now — dates and comment wrap through the preset's
           For now they keep the app's own wrap utilities; `unocss-preset-quasar`
           ships the documented `q-item__label--wrap` variant, and the classes move
           there in the commit that pins that release. -->
      <q-item-label
        v-if="modelValue.startTime && modelValue.endTime"
        class="whitespace-normal overflow-visible"
      >
        {{
          formatDates(
            modelValue.startDate,
            modelValue.startTime!.name,
            modelValue.endDate,
            modelValue.endTime!.name
          )
        }}
      </q-item-label>
      <q-item-label v-if="modelValue.startTime && modelValue.endTime" caption>
        <a class="text-italic">
          {{ `${modelValue.days} ${lang.booking.days}` }}
        </a>
        <template v-if="petNames.length">
          -
          <a class="text-italic">
            {{ petNames.join(', ') }}
          </a>
        </template>
      </q-item-label>
      <q-item-label
        v-if="modelValue.comments"
        caption
        class="whitespace-normal overflow-visible"
      >
        {{ modelValue.comments }}
      </q-item-label>
      <q-item-label v-if="modelValue.startTime && modelValue.endTime" caption>
        {{ formatDate(modelValue.modifiedAt) }}
      </q-item-label>
    </q-item-section>
  </q-item>
</template>

<script lang="ts">
export default {
  name: 'BookingStatusItem'
}
</script>

<script setup lang="ts">
import { date as dateUtil } from 'quasar'
import { useLang } from '..//../lang/index.js'
import type { BookingStatus, Pet } from '@petboarding/api/zod'
import { computed } from 'vue'
import { toRefs } from 'vue'
import { formatBookingDates } from './BookingItemContent.vue'
import { useQuasar } from 'quasar'

export interface Props {
  modelValue: BookingStatus
  pets?: Pet[]
}
const props = defineProps<Props>()

const lang = useLang()
const $q = useQuasar()

const { modelValue, pets } = toRefs(props)
const formatDates = (
  startDate: string,
  startTime: string,
  endDate: string,
  endTime: string
) => {
  return formatBookingDates({
    startDate,
    startTime,
    endDate,
    endTime,
    lang: lang.value,
    locale: $q.lang.isoName
  })
}

const petNames = computed(() => {
  let names: string[] = []
  if (pets?.value) {
    names = pets.value
      .filter((pet) => modelValue.value.petIds.includes(pet.id))
      .map((pet) => pet.name)
  }
  return names
})

const formatDate = (date: string | null) => {
  if (date) return dateUtil.formatDate(new Date(date), 'DD MMM YYYY HH:mm')
  return '-'
}
</script>
