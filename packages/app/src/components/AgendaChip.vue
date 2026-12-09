<template>
  <!-- One line per pet, not a card: a day cell holds cells, so a pet is a single row — the time it
       arrives or leaves, its name, its badges, all in flow. The fill names the day type (the two
       swatches PetLegend explains); the glyph is the day view's luxury, because a week column has
       ~126px and the row already spends it on the time. -->
  <div
    class="agenda-chip px-1 border-b border-[var(--q-outline-variant)] last:border-0"
  >
    <div
      v-for="(pet, index) in modelValue.pets"
      :key="pet.id"
      class="agenda-chip__line flex min-w-0 items-center gap-1"
    >
      <q-icon
        v-if="showEventIcon"
        class="shrink-0"
        :name="AGENDA_EVENT_ICONS[type]"
        size="0.9em"
      />
      <pet-chip
        :overline="timeLabel"
        :title="slotLabel ? `${slotLabel} ${timeLabel}`.trim() : undefined"
        :model-value="pet"
        :show-last-name="showLastName"
        :show-full-last-name="showFullLastName"
        :class="[
          fill.fill,
          fill.ink,
          {
            'text-strike':
              modelValue.status?.status === 'canceled' ||
              modelValue.status === 'canceled'
          }
        ]"
        :on-name-click="openName"
        compact
        show-badge
        @open-pet="emit('openPets', petIds)"
      >
        <!-- Badges go in the chip's own badge row, in flow after the name: an out-of-flow badge
             (the old `bottom-badge`) painted over the row above it. -->
        <template v-if="showsBadges(index)" #badge>
          <q-badge
            v-if="hasAppointment && index === 0"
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
            v-if="isDoubleBooked"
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
  onOpenPets?: (payload: { ids: number[] }) => void
  onOpenBooking?: (id: number) => void
  showLastName?: boolean
  /** The day column has the measure for a whole surname, a week column keeps the abbreviation,
   * and only a column that wide can afford the event glyph. */
  showFullLastName?: boolean
  showEventIcon?: boolean
}

const props = defineProps<Props>()
const emit = defineEmits<{
  (e: 'openPets', ids: number[]): void
  (e: 'openBooking', id: number): void
}>()
const lang = useLang()

const { modelValue } = toRefs(props)
const petIds = computed(
  () => modelValue.value.pets?.map((pet) => pet.id!) || []
)

// The clock, not the slot's name: "09:00" is both the fact n22 asks for and the narrower string —
// "Morning" measured 46px of a 110px row, which is what pushed the badges onto a second line.
// The slot name survives as the row's accessible label, because "Morning" is the shop's word for it.
const timeLabel = computed(() => {
  // The column stores `10:00:00`; a row reads `10:00`.
  if (props.type === 'arrival' && 'startTime' in modelValue.value)
    return modelValue.value.startTime?.startTime?.slice(0, 5) ?? ''
  if (props.type === 'departure' && 'endTime' in modelValue.value)
    return modelValue.value.endTime?.endTime?.slice(0, 5) ?? ''
  return ''
})

const slotLabel = computed(() => {
  if (props.type === 'arrival' && 'startTime' in modelValue.value)
    return modelValue.value.startTime?.name ?? ''
  if (props.type === 'departure' && 'endTime' in modelValue.value)
    return modelValue.value.endTime?.name ?? ''
  return ''
})

/** The fill names the day type, the same two roles PetLegend explains. A role is applied as a
 * class: Quasar's `color` prop prefixes `bg-` to a palette name, and a role already names its own
 * background. */
const fill = computed(() =>
  props.type === 'daycare'
    ? {
        fill: `bg-${PET_DAY_TYPE_COLORS.daycare}`,
        ink: `text-${PET_DAY_TYPE_COLORS.daycareInk}`
      }
    : {
        fill: `bg-${PET_DAY_TYPE_COLORS.booking}`,
        ink: `text-${PET_DAY_TYPE_COLORS.bookingInk}`
      }
)

/** The appointment badge belongs to the booking, so it rides on its first pet's line. */
const hasAppointment = computed(
  () =>
    'services' in modelValue.value &&
    Boolean(
      modelValue.value.services?.some(
        (service) => service.service.type === 'appointment'
      )
    )
)

/** A daycare day carries no booking, so it is never double bookable. */
const isDoubleBooked = computed(
  () =>
    'isDoubleBooked' in modelValue.value &&
    Boolean(modelValue.value.isDoubleBooked)
)

const showsBadges = (index: number) =>
  Boolean(isDoubleBooked.value || (hasAppointment.value && index === 0))

/** The name carries the pet's page: the row is too short to be its own control, and a name is
 * what a reader reaches for. */
const openName = () => emit('openPets', petIds.value)
</script>

<style scoped>
/* One line per pet. The row's own layout (the name yields last, the badges wrap below it) lives in
   PetChip, where the compact variant is defined; this block only sizes a row to a day cell. */
.agenda-chip :deep(.q-chip) {
  margin: 0;
  min-width: 0;
  /* The row is the cell: a content-sized chip leaves 91px of a 127px column, which is where the
     name and two badges stopped fitting on one line (measured 91 needed 94). */
  width: 100%;
  max-width: 100%;
  padding-inline: var(--q-space-xs);
}

.agenda-chip :deep(.q-chip__content) {
  min-width: 0;
  /* the chip's 1.25em content bump is card scale; a row reads the chip's own label-large */
  font-size: 1em;
}

.agenda-chip :deep(.q-chip__content > div) {
  min-width: 0;
  max-width: 100%;
}

/* `.text-overline` carries a 2rem line box and 0.17em tracking — a card's heading scale — so in a
   row the time is set at its own line box, or every line would be as tall as a heading. */
.agenda-chip :deep(.q-chip__content .text-overline) {
  font-size: 11px;
  letter-spacing: 0;
  line-height: 1.4;
}
</style>
