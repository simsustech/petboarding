<template>
  <!-- One line per pet, not a card: the day column holds a cell, so the chip is a row whose
       overline is the time and whose glyph is the event. The fill is the day type (the legend's own
       two swatches), because a fill per event named nothing the reader could look up. -->
  <div
    class="agenda-chip px-2 py-1 border-b border-[var(--q-outline-variant)] last:border-0"
  >
    <pet-chip
      v-for="(pet, index) in modelValue.pets"
      :key="pet.id"
      :overline="timeLabel"
      :model-value="pet"
      :show-last-name="showLastName"
      :show-full-last-name="showFullLastName"
      :selected="selectedPets?.includes(pet.id!)"
      :class="{
        'text-strike':
          modelValue.status?.status === 'canceled' ||
          modelValue.status === 'canceled'
      }"
      compact
      show-badge
      :icon="AGENDA_EVENT_ICONS[type]"
      :color="fill.color"
      :text-color="fill.ink"
      @click="emit('click', { data: pet.id!, done: () => {} })"
      @open-pet="emit('openPets', petIds)"
    >
      <template
        v-if="
          modelValue.isDoubleBooked ||
          (modelValue.services?.some(
            (service) => service.service.type === 'appointment'
          ) &&
            index === 0)
        "
        #bottom-badge
      >
        <q-badge
          v-if="
            modelValue.services?.some(
              (service) => service.service.type === 'appointment'
            ) && index === 0
          "
          :color="AGENDA_CHIP_BADGE_COLORS.appointment"
          :text-color="AGENDA_CHIP_BADGE_INK_COLORS.appointment"
          rounded
        >
          <q-icon
            class="q-ma-none q-pa-none"
            :name="AGENDA_CHIP_BADGE_ICONS.appointment"
            size="0.8em"
          />
        </q-badge>
        <q-badge
          v-if="modelValue.isDoubleBooked"
          :color="AGENDA_CHIP_BADGE_COLORS.isDoubleBooked"
          :text-color="AGENDA_CHIP_BADGE_INK_COLORS.isDoubleBooked"
          rounded
        >
          <q-icon
            class="q-ma-none q-pa-none"
            :name="AGENDA_CHIP_BADGE_ICONS.isDoubleBooked"
            size="0.8em"
          />
        </q-badge>
      </template>
      <template #menu-items>
        <q-item
          v-if="onOpenBooking && modelValue.id"
          clickable
          @click="emit('openBooking', modelValue.id)"
        >
          <q-item-section>
            <q-item-label>
              {{ lang.booking.messages.openBooking }}
            </q-item-label>
          </q-item-section>
        </q-item>
      </template>
    </pet-chip>
  </div>
</template>

<script lang="ts">
export default {
  name: 'AgendaChip',
  inheritAttrs: false
}
</script>

<script setup lang="ts">
import type { Booking, DaycareDate } from '@petboarding/api/zod'
import { computed, toRefs } from 'vue'

import { useLang } from '../lang/index.js'
import {
  AGENDA_CHIP_BADGE_COLORS,
  AGENDA_CHIP_BADGE_INK_COLORS,
  AGENDA_CHIP_BADGE_ICONS,
  AGENDA_EVENT_ICONS,
  PET_DAY_TYPE_COLORS
} from '../configuration.js'
import PetChip from './pet/PetChip.vue'

export interface Props {
  modelValue: Booking | DaycareDate
  type: 'arrival' | 'departure' | 'stay' | 'daycare'
  selectedPets?: number[]
  onOpenPets?: (payload: { ids: number[] }) => void
  onOpenBooking?: (id: number) => void
  showLastName?: boolean
  /** The day column has the measure for a whole surname; a week column keeps the abbreviation. */
  showFullLastName?: boolean
}

const props = defineProps<Props>()
const emit = defineEmits<{
  (
    e: 'click',
    {
      data,
      done
    }: {
      data: number
      done: () => void
    }
  ): void
  (e: 'openPets', ids: number[]): void
  (e: 'openBooking', id: number): void
}>()
const lang = useLang()

const { modelValue } = toRefs(props)
const petIds = computed(
  () => modelValue.value.pets?.map((pet) => pet.id!) || []
)

const timeLabel = computed(() => {
  if (
    props.type === 'arrival' &&
    'startTime' in modelValue.value &&
    modelValue.value.startTime?.name
  )
    return `${modelValue.value.startTime.name}`
  if (
    props.type === 'departure' &&
    'endTime' in modelValue.value &&
    modelValue.value.endTime?.name
  )
    return `${modelValue.value.endTime.name}`
  return ''
})

/** The fill names the day type, the same two values PetLegend explains. */
const fill = computed(() =>
  props.type === 'daycare'
    ? {
        color: PET_DAY_TYPE_COLORS.daycare,
        ink: PET_DAY_TYPE_COLORS.daycareInk
      }
    : {
        color: PET_DAY_TYPE_COLORS.booking,
        ink: PET_DAY_TYPE_COLORS.bookingInk
      }
)
</script>

<style scoped>
/* A chip in a column is a row, so its content stays on one line while the column has room and
   wraps below that rather than clipping a name or a badge. */
.agenda-chip :deep(.q-chip__content > div) {
  flex-wrap: wrap;
  max-width: 100%;
}
</style>
