<template>
  <q-item v-bind="attrs">
    <q-item-section>
      <q-item-label
        class="text-[12px] font-500 uppercase tracking-[2px] text-[var(--q-on-surface-variant)]"
      >
        {{ lang.pet.fields.category }}
      </q-item-label>
      <q-item-label>
        {{ categoryName }}
      </q-item-label>
    </q-item-section>
  </q-item>
</template>

<script lang="ts">
export default {
  name: 'PetCategoryItem'
}
</script>

<script setup lang="ts">
import { computed, useAttrs } from 'vue'

import { useLang } from '../../lang/index.js'
import type { Category, Pet } from '@petboarding/api/zod'

export interface Props {
  modelValue?: number
  species: Pet['species']
  categories: Record<Pet['species'], Record<number, Category>>
}
const props = defineProps<Props>()

const attrs = useAttrs()

const lang = useLang()

// The categories and the pets are two requests: a card that renders while the category tree is still
// in flight used to throw `Cannot read properties of undefined` and take the render down with it
// (measured on the pets index, which now shows pets immediately). A missing lookup is a dash.
const categoryName = computed(() => {
  if (!props.modelValue) return '-'
  return props.categories?.[props.species]?.[props.modelValue]?.name ?? '-'
})
</script>
