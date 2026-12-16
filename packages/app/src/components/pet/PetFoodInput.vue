<template>
  <q-field :label="lang.pet.fields.food" stack-label class="pet-food-input">
    <template #control>
      <div
        class="pet-food-row flex items-stretch gap-[4px] h-[calc(var(--q-field-control-height-labeled,48px)_-_22px)]"
      >
        <div
          class="pet-food-cell min-w-0 flex items-center"
          style="flex: 1; min-width: 0"
        >
          <input
            :value="modelValue.timesADay"
            type="number"
            step="1"
            inputmode="numeric"
            :aria-label="lang.pet.food.fields.timesADay"
            :placeholder="lang.pet.food.fields.timesADay"
            class="pet-food-native pet-food-number text-right w-full h-full bg-transparent [border-top:0] [border-right:0] [border-left:0] [border-bottom:1px_solid_rgba(0,0,0,0.24)] text-inherit [font:inherit] py-[2px] px-0"
            @input="onTimesPerDay"
          />
          <span class="pet-food-suffix flex-none">x</span>
        </div>
        <div
          class="pet-food-cell min-w-0 flex items-center"
          style="flex: 2; min-width: 0"
        >
          <input
            :value="modelValue.amount"
            type="number"
            step="0.1"
            inputmode="numeric"
            :aria-label="lang.pet.food.fields.amount"
            :placeholder="lang.pet.food.fields.amount"
            class="pet-food-native pet-food-number text-right w-full h-full bg-transparent [border-top:0] [border-right:0] [border-left:0] [border-bottom:1px_solid_rgba(0,0,0,0.24)] text-inherit [font:inherit] py-[2px] px-0"
            @input="onAmount"
          />
        </div>
        <div
          class="pet-food-cell min-w-0 flex items-center"
          style="flex: 2; min-width: 0"
        >
          <select
            :value="modelValue.amountUnit"
            :aria-label="lang.pet.food.fields.amountUnit"
            class="pet-food-native w-full h-full bg-transparent [border-top:0] [border-right:0] [border-left:0] [border-bottom:1px_solid_rgba(0,0,0,0.24)] text-inherit [font:inherit] py-[2px] px-0"
            @change="onAmountUnit"
          >
            <option
              v-for="option in amountUnitOptions"
              :key="option.value"
              :value="option.value"
            >
              {{ option.label }}
            </option>
          </select>
        </div>
        <div
          class="pet-food-cell min-w-0 flex items-center"
          style="flex: 7; min-width: 0"
        >
          <input
            :value="modelValue.kind"
            :aria-label="lang.pet.food.fields.kind"
            :placeholder="lang.pet.food.fields.kind"
            class="pet-food-native pet-food-kind text-left w-full h-full bg-transparent [border-top:0] [border-right:0] [border-left:0] [border-bottom:1px_solid_rgba(0,0,0,0.24)] text-inherit [font:inherit] py-[2px] px-0"
            @input="onKind"
          />
        </div>
      </div>
    </template>
  </q-field>
</template>

<script setup lang="ts">
import type { Pet } from '@petboarding/api/zod'
import { computed, toRefs } from 'vue'
import { useLang } from '../../lang/index.js'
import { extend } from 'quasar'

interface Props {
  modelValue: Pet['food']
}

const props = defineProps<Props>()
const emit = defineEmits<{
  (
    e: 'update:model-value',
    food: {
      timesADay: number
      amount: number
      amountUnit: 'gram' | 'pieces'
      kind: string
    }
  ): void
}>()

const lang = useLang()

const { modelValue } = toRefs(props)

const amountUnitOptions = computed(() => [
  {
    label: lang.value.pet.food.unit.gram,
    value: 'gram'
  },
  {
    label: lang.value.pet.food.unit.pieces,
    value: 'pieces'
  }
])

const updateKey = (key: string, value: unknown) =>
  emit(
    'update:model-value',
    extend(true, {}, modelValue.value, { [key]: value })
  )

const onTimesPerDay = (event: Event) =>
  updateKey(
    'timesADay',
    Math.round(Number((event.target as HTMLInputElement).value))
  )

const onAmount = (event: Event) =>
  updateKey(
    'amount',
    Math.round(Number((event.target as HTMLInputElement).value) * 100) / 100
  )

const onAmountUnit = (event: Event) =>
  updateKey('amountUnit', (event.target as HTMLSelectElement).value)

const onKind = (event: Event) =>
  updateKey('kind', (event.target as HTMLInputElement).value)
</script>
