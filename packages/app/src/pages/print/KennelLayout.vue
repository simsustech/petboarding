<template>
  <div class="page p-1em print:p-0">
    <!-- The screen gets a title and a way back; the board below is the sheet, unchanged. -->
    <h1 class="print:hidden text-[19px] font-600 mb-1">
      {{ lang.kennellayout.title }} —
      {{ formatDate(selectedDate, { dateStyle: 'medium' }) }}
    </h1>
    <a
      data-print-back
      class="print:hidden inline-block mb-3 text-[12.5px] underline"
      :href="`/employee/kennellayout/${selectedDate}`"
      >{{ lang.pageState.back }}</a
    >
    <div class="row justify-center text-[15px] font-500">
      {{ formatDate(selectedDate, { dateStyle: 'medium' }) }}
    </div>
    <div id="waitlist" class="row pt-0px mt-0px">
      <pet-chip
        v-for="pet in internalPetKennels.filter((pet) => pet.kennelId === null)"
        :id="`pet${pet.id}`"
        :key="pet.id"
        :class="{
          'col-auto': true,
          'bg-white': true,
          // 'bg-blue-2': pet.bookingId,
          // 'bg-yellow-2': pet.daycareDateId,
          'py-0px': true
        }"
        :model-value="pet"
        show-last-name
      >
      </pet-chip>
    </div>
    <div class="q-col-gutter-md row">
      <div
        v-for="building in buildings"
        :key="building.id"
        class="col-12 pt-0px mt-0px"
      >
        <div class="col-12 row justify-center text-[15px] font-500 q-mb-none">
          {{ building.name }}
        </div>
        <div class="grid grid-cols-12 gap-1">
          <div
            v-for="kennel in building.kennels"
            :key="kennel.id"
            class="col-span-3 p-0px bg-white border-solid"
            :style="{
              'border-width': '3px',
              'min-width': '75px'
            }"
          >
            <div
              class="text-[15px] font-500 text-center p-0 m-0 line-height-1.2em"
            >
              {{ kennel.name }}
            </div>
            <div
              v-if="
                internalPetKennels.find((pet) => pet.kennelId === kennel.id)
              "
              :id="`kennel${kennel.id}`"
              class="text-center q-pl-none q-pr-none q-pt-none q-pb-xs"
            >
              <div
                v-for="pet in internalPetKennels.filter(
                  (pet) => pet.kennelId === kennel.id
                )"
                :id="`pet${pet.id}`"
                :key="pet.id"
                class="row justify-center"
              >
                <pet-chip
                  :id="`pet${pet.id}`"
                  :class="{
                    'bg-white': true,
                    'text-italic': pet.daycareDateId,
                    'py-0px': true
                  }"
                  :model-value="pet"
                  show-badge
                  show-last-name
                >
                </pet-chip>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { extend, useMeta } from 'quasar'
import { onBeforeRouteUpdate, useRoute } from 'vue-router'
import { formatDate } from '../../tools.js'
import { useLang } from '../../lang/index.js'
import PetChip from '../../components/pet/PetChip.vue'
import type { Pet } from '@petboarding/api/zod'
import { useEmployeeGetPetKennelsQuery } from 'src/queries/employee/petKennel.js'
import { useEmployeeGetBuildingsQuery } from 'src/queries/employee/building.js'

const lang = useLang()
const route = useRoute()

onBeforeRouteUpdate((to) => {
  if (to.params.date && !Array.isArray(to.params.date)) {
    selectedDate.value = to.params.date
  }
})

const internalPetKennels = ref<
  (Pick<Pet, 'id' | 'name' | 'food' | 'medicines'> & {
    customer: {
      lastName: string
    }
    kennelId: number | null
    bookingId?: number
    daycareDateId?: number
  })[]
>([])

const { buildings, refetch: executeBuildings } = useEmployeeGetBuildingsQuery()
const {
  petKennels,
  refetch: executePets,
  selectedDate
} = useEmployeeGetPetKennelsQuery()
selectedDate.value = !Array.isArray(route.params.date)
  ? route.params.date
  : new Date().toISOString().slice(0, 10)

useMeta({
  title: `kennel layout ${selectedDate.value}`
})
// const { data: buildings, execute: executeBuildings } = useQuery(
//   'employee.getBuildings'
// )
// const { data: petKennels, execute: executePets } = useQuery(
//   'employee.getPetKennels',
//   {
//     args: reactive({
//       date: selectedDate
//     })
//   }
// )

watch(
  () => petKennels.value,
  () => {
    if (petKennels.value)
      internalPetKennels.value = petKennels.value.map((val) => extend({}, val))
  }
)

onMounted(async () => {
  await executeBuildings()
  await executePets()
  // internalPetKennels.value = petKennels.value.map((val) => extend({}, val))
})
</script>

<style>
/* `@page` sizes the printed sheet, not an element: no utility styles it and no rule can carry a
   document-level at-rule. The page's own insets (`p-1em print:p-0`) are utilities; this is only the
   paper's margin, which two routes set differently. */
@media print {
  @page {
    size: auto;
    margin: 10mm;
  }
}
</style>
