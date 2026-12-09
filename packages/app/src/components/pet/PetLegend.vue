<template>
  <!--
    One line, wrapped, not a six-column grid: `col-12 col-sm` made six 148px columns, so a legend
    that is read once per board open took two ragged rows and pushed the board down the page. The two
    day types lead it, because they are what the chips' fills mean.
  -->
  <div
    class="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] leading-5 text-[var(--q-on-surface-variant)]"
  >
    <span
      v-for="dayType in DAY_TYPES"
      :key="dayType.label"
      class="flex items-center gap-1.5"
    >
      <q-badge
        :class="[dayType.fill, dayType.ink]"
        rounded
        class="h-2.5 w-2.5 p-0"
      />
      {{ dayType.label }}
    </span>
    <span
      v-for="badge in BADGES"
      :key="badge.key"
      class="flex items-center gap-1.5"
    >
      <q-badge
        :color="PET_CHIP_BADGE_COLORS[badge.key]"
        :text-color="PET_CHIP_BADGE_INK_COLORS[badge.key]"
        rounded
      >
        <q-icon :name="PET_CHIP_BADGE_ICONS[badge.key]" size="0.8em" />
      </q-badge>
      {{ badge.label }}
    </span>
    <span
      v-for="alert in PET_ALERTS"
      :key="alert.value"
      class="flex items-center gap-1.5"
    >
      <q-badge
        :color="PET_ALERT_COLORS[alert.value]"
        :text-color="PET_ALERT_INK_COLORS[alert.value]"
        rounded
      >
        <q-icon :name="alert.icon" size="0.8em" />
      </q-badge>
      {{ lang.pet.alerts[alert.value as keyof typeof lang.pet.alerts] }}
    </span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useLang } from '../../lang/index.js'
import {
  PET_ALERT_COLORS,
  PET_ALERT_INK_COLORS,
  PET_CHIP_BADGE_COLORS,
  PET_CHIP_BADGE_INK_COLORS,
  PET_CHIP_BADGE_ICONS,
  PET_DAY_TYPE_COLORS
} from '../../configuration.js'
import { PET_ALERTS } from '@petboarding/tools/constants'

const lang = useLang()

const DAY_TYPES = computed(() => [
  {
    label: lang.value.booking.title,
    fill: `bg-${PET_DAY_TYPE_COLORS.booking}`,
    ink: `text-${PET_DAY_TYPE_COLORS.bookingInk}`
  },
  {
    label: lang.value.daycare.title,
    fill: `bg-${PET_DAY_TYPE_COLORS.daycare}`,
    ink: `text-${PET_DAY_TYPE_COLORS.daycareInk}`
  }
])

const BADGES = computed(
  () =>
    [
      {
        key: 'food' as const,
        label: lang.value.pet.messages.foodMoreThanTwoTimesADay
      },
      {
        key: 'medicines' as const,
        label: lang.value.pet.messages.hasMedication
      },
      {
        key: 'vaccinations' as const,
        label: lang.value.pet.vaccination.missingVaccinations
      }
    ] as const
)
</script>
