<template>
  <!--
    A chip's glyph names the event and its fill names the day type, so both are explained here: the
    fill by PetLegend (the two day types), the glyph by the row below. Neither restates the other.
  -->
  <div
    class="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] leading-5 text-[var(--q-on-surface-variant)]"
  >
    <span
      v-for="event in EVENTS"
      :key="event.key"
      class="flex items-center gap-1.5"
    >
      <q-icon :name="AGENDA_EVENT_ICONS[event.key]" size="1.1em" />
      {{ event.label }}
    </span>
  </div>
  <div class="row q-mt-sm">
    <div class="col-12 col-sm">
      <q-badge
        rounded
        :color="AGENDA_CHIP_BADGE_COLORS.appointment"
        :text-color="AGENDA_CHIP_BADGE_INK_COLORS.appointment"
      >
        <q-icon
          class="q-ma-none q-pa-none"
          :name="AGENDA_CHIP_BADGE_ICONS.appointment"
          size="0.8em"
        />
      </q-badge>
      {{ lang.service.type.appointment }}
    </div>
    <div class="col-12 col-sm">
      <q-badge
        class="q-ml-lg"
        rounded
        :color="AGENDA_CHIP_BADGE_COLORS.isDoubleBooked"
        :text-color="AGENDA_CHIP_BADGE_INK_COLORS.isDoubleBooked"
      >
        <q-icon
          class="q-ma-none q-pa-none"
          :name="AGENDA_CHIP_BADGE_ICONS.isDoubleBooked"
          size="0.8em"
        />
      </q-badge>
      {{ lang.booking.messages.isDoubleBooked }}
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import {
  AGENDA_CHIP_BADGE_COLORS,
  AGENDA_CHIP_BADGE_INK_COLORS,
  AGENDA_CHIP_BADGE_ICONS,
  AGENDA_EVENT_ICONS
} from '../../configuration.js'
import { useLang } from '../../lang/index.js'

const lang = useLang()

const EVENTS = computed(() =>
  (['arrival', 'departure', 'stay', 'daycare'] as const).map((key) => ({
    key,
    label: {
      arrival: lang.value.openingTime.type.arrival,
      departure: lang.value.openingTime.type.departure,
      stay: lang.value.agenda.stay,
      daycare: lang.value.daycare.title
    }[key]
  }))
)
</script>
