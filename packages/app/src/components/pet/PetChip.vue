<template>
  <q-chip
    :class="{
      'q-mb-md': $slots['bottom-badge'],
      'pet-chip--compact': compact
    }"
    :style="
      compact
        ? { 'max-width': '100%' }
        : { 'max-width': '12em', height: '100%' }
    "
  >
    <!-- Kept: component-specific wrapping. The chip's label is user content, so the
         `white-space: normal` is about this text, not a Quasar chip defect. -->
    <div
      :style="{
        'white-space': 'normal !important'
      }"
      :class="compact ? 'row items-center q-gutter-xs' : ''"
    >
      <div v-if="overline" class="text-overline">{{ overline }}</div>
      <div>{{ label }}</div>
      <div v-if="!compact" class="text-caption">{{ food }}</div>
      <div v-if="caption" class="text-caption">{{ caption }}</div>
      <div
        v-if="showBadge || $slots['badge']"
        class="row items-center q-gutter-xs"
      >
        <q-badge
          v-if="modelValue.food?.timesADay > 2"
          :style="{
            padding: '0px',
            'padding-left': '3px',
            'padding-right': '3px'
          }"
          :color="PET_CHIP_BADGE_COLORS.food"
          :text-color="PET_CHIP_BADGE_INK_COLORS.food"
          rounded
        >
          <q-icon
            class="q-ma-none q-pa-none"
            :name="PET_CHIP_BADGE_ICONS.food"
            size="0.8em"
          />
          <!-- Badges are icon-only, so each carries its meaning as a tooltip —
               the same wording the page legend uses (PetLegend.vue). -->
          <q-tooltip>{{
            lang.pet.messages.foodMoreThanTwoTimesADay
          }}</q-tooltip>
        </q-badge>
        <q-badge
          v-if="modelValue.medicines"
          :style="{
            padding: '0px',
            'padding-left': '3px',
            'padding-right': '3px'
          }"
          :color="PET_CHIP_BADGE_COLORS.medicines"
          :text-color="PET_CHIP_BADGE_INK_COLORS.medicines"
          rounded
        >
          <q-icon
            class="q-ma-none q-pa-none"
            :name="PET_CHIP_BADGE_ICONS.medicines"
            size="0.8em"
          />
          <q-tooltip>{{ lang.pet.messages.hasMedication }}</q-tooltip>
        </q-badge>
        <q-badge
          v-if="!modelValue.hasRequiredVaccinations"
          :style="{
            padding: '0px',
            'padding-left': '3px',
            'padding-right': '3px'
          }"
          :color="PET_CHIP_BADGE_COLORS.vaccinations"
          :text-color="PET_CHIP_BADGE_INK_COLORS.vaccinations"
          rounded
        >
          <q-icon
            class="q-ma-none q-pa-none"
            :name="PET_CHIP_BADGE_ICONS.vaccinations"
            size="0.8em"
          />
          <q-tooltip>{{ lang.pet.vaccination.missingVaccinations }}</q-tooltip>
        </q-badge>
        <q-badge
          v-for="alert in modelValue.alerts"
          :key="alert.condition"
          :style="{
            padding: '0px',
            'padding-left': '3px',
            'padding-right': '3px'
          }"
          :color="PET_ALERT_COLORS[alert.condition]"
          :text-color="PET_ALERT_INK_COLORS[alert.condition]"
          data-testid="pet-alert-badge"
          rounded
        >
          <q-icon
            class="q-ma-none q-pa-none"
            :name="PET_ALERT_ICONS[alert.condition]"
            size="0.8em"
          />
          <q-tooltip>{{ lang.pet.alerts[alert.condition] }}</q-tooltip>
        </q-badge>
        <slot name="badge"></slot>
      </div>
    </div>
    <q-icon
      v-if="showImage && modelValue.image && !compact"
      name="i-mdi-camera"
      flat
      round
      size="sm"
      @contextmenu.stop="(e) => e.preventDefault()"
      @touchstart.stop="(e) => e.preventDefault()"
      @click.stop="(e) => e.preventDefault()"
    >
      <q-tooltip>
        <div class="column">
          <base64-image
            :style="{
              'min-width': '250px'
            }"
            :model-value="modelValue.image"
          />
        </div>
      </q-tooltip>
    </q-icon>
    <q-menu
      v-if="(onOpenPet && modelValue.id) || $slots['menu-items']"
      context-menu
    >
      <q-item clickable>
        <q-item-section @click="emit('openPet', modelValue.id)">
          {{ lang.pet.labels.open }}
        </q-item-section>
      </q-item>
      <slot name="menu-items"></slot>
    </q-menu>

    <q-badge
      v-if="$slots['bottom-badge']"
      style="bottom: -115%"
      floating
      color="transparent"
    >
      <slot name="bottom-badge"></slot>
    </q-badge>
  </q-chip>
</template>

<style lang="sass">
// Dense variant for list contexts (kennel-picker rows). The page variant is a
// multi-line card-scale chip; here the same identity reads on one line so an
// occupied row keeps the list's rhythm instead of doubling it.
.pet-chip--compact
  height: auto !important
  min-height: 0
  padding-top: 2px
  padding-bottom: 2px

.pet-chip--compact .q-chip__content
  align-items: center
</style>

<script setup lang="ts">
import type {
  Pet as PetType,
  Customer as CustomerType
} from '@petboarding/api/zod'
import { useLang } from '../../lang/index.js'
import Base64Image from '../Base64Image.vue'
import { computed, toRefs } from 'vue'
import {
  PET_CHIP_BADGE_COLORS,
  PET_CHIP_BADGE_INK_COLORS,
  PET_CHIP_BADGE_ICONS,
  PET_ALERT_COLORS,
  PET_ALERT_INK_COLORS,
  PET_ALERT_ICONS
} from 'src/configuration.js'

type Pet = Pick<
  PetType,
  | 'id'
  | 'name'
  | 'image'
  | 'hasRequiredVaccinations'
  | 'medicines'
  | 'food'
  | 'alerts'
> & {
  customer?: Pick<CustomerType, 'lastName'>
}

interface Props {
  modelValue: Pick<
    Pet,
    | 'id'
    | 'name'
    | 'customer'
    | 'image'
    | 'hasRequiredVaccinations'
    | 'medicines'
    | 'food'
    | 'alerts'
  >
  showImage?: boolean
  showLastName?: boolean
  // A band has room where a card does not: keep the customer's whole name instead of
  // the three-character abbreviation the card-scale chip uses to stay inside 12em.
  showFullLastName?: boolean
  onOpenPet?: boolean | Function
  showBadge?: boolean
  showFood?: boolean
  compact?: boolean
  overline?: string
  caption?: string
}

const props = defineProps<Props>()

const lang = useLang()

const emit = defineEmits<{
  (e: 'openPet', id: number): void
}>()

const { modelValue, showLastName, showFullLastName } = toRefs(props)
const truncate = (str: string, n: number) =>
  str.length > n ? str.slice(0, n) + '...' : str

const truncateLastName = (lastName: string) => {
  if (showFullLastName.value) return lastName
  const parts = lastName.split(' ')
  parts.splice(-1, 1, truncate(parts.at(-1) || '', 3))
  return parts.join(' ')
}

const label = computed(
  () =>
    `${modelValue.value.name} ${showLastName.value ? truncateLastName(modelValue.value.customer?.lastName || '') : ''}`
)

const food = computed(() =>
  modelValue.value.food
    ? `${modelValue.value.food?.timesADay ?? ''}x ${modelValue.value.food?.amount || ''} 
                    ${lang.value.pet.food.unit[modelValue.value.food?.amountUnit] ?? ''} ${modelValue.value.food?.kind}`
    : ''
)

// The compact variant carries identity + rating only: the page's food line is
// not written out, and its `timesADay` prefix is not echoed either — a bare
// `2x` reads as an unexplained multiplier. Extra feeding is signalled by the
// food badge, which appears only above two meals a day.
</script>
