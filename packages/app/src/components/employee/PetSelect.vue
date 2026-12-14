<template>
  <q-select
    v-bind="attrs"
    :model-value="modelValue"
    :options="options"
    :label="lang.search"
    emit-value
    map-options
    fill-input
    use-input
    input-debounce="500"
    hide-selected
    @filter="filterFn"
    @update:model-value="$emit('update:model-value', $event)"
  >
    <!-- No `#before` passthrough: forwarding an unused slot makes Quasar render
         the empty `.q-field__before` marginal anyway (12px of padding beside the
         input, and — before the preset's field-root fix — a second stacked row).
         Nothing in the app passes `#before`; `#prepend` below is the one in use. -->
    <template #option="{ itemProps, opt }">
      <q-item
        v-bind="itemProps"
        :class="{
          'bg-surface-container-high text-on-surface-variant': opt.deceased
        }"
      >
        <q-item-section>
          <q-item-label>
            {{ opt.label }}
          </q-item-label>
        </q-item-section>
        <q-item-section side>
          <slot name="side" v-bind="{ itemProps, opt }" />

          <q-rating
            v-if="opt.rating && !slots.side"
            :model-value="opt.rating"
            icon="i-mdi-star-border"
            icon-selected="i-mdi-star"
            icon-half="i-mdi-star-half"
          />
        </q-item-section>
      </q-item>
    </template>
  </q-select>
</template>

<script lang="ts">
export default {
  name: 'EmployeePetSelect'
}
</script>

<script setup lang="ts">
import { ref, toRefs, useAttrs, useSlots } from 'vue'
import { useLang } from '../../lang/index.js'
import { useEmployeeSearchPetsQuery } from 'src/queries/employee/pet.js'

export interface Props {
  modelValue?: number | number[]
}
const slots = useSlots()
const props = defineProps<Props>()
const attrs = useAttrs()

const lang = useLang()
const { modelValue } = toRefs(props)

const {
  pets: data,
  refetch: execute,
  searchPhrase
} = useEmployeeSearchPetsQuery()

const options = ref([])

/**
 * The filter is asynchronous (a search request), so `update` is called **after** the answer:
 * filling the option list inside the callback that has already resolved left the menu showing a
 * previous set, and a click on a row of it was swallowed — the labels hub kept the first pet and
 * silently dropped the second.
 */
const filterFn = (val: string, update: (fn: () => void) => void) => {
  const petOptions = () =>
    data.value.map((pet) => ({
      label: `${pet.name} ${pet.lastName} - ${pet.breed} - ${
        lang.value.pet.genders[pet.gender]
      }`,
      value: pet.id,
      rating: pet.rating,
      deceased: pet.deceased
    }))

  if (val === '') {
    update(() => {
      options.value = []
    })
    return
  }

  searchPhrase.value = val.toLowerCase()
  execute()
    .then(() => {
      update(() => {
        options.value = petOptions()
      })
    })
    .catch(() => {
      update(() => {
        options.value = []
      })
    })
}
</script>
