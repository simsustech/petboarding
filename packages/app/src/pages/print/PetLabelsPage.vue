<template>
  <div class="p-1em print:p-0">
    <!-- The screen gets a title and a way back; the label stack is the sheet and starts exactly
         where it always did, because everything above it is `print:hidden`. -->
    <h1 class="print:hidden text-[19px] font-600 mb-1">
      {{ `${lang.labelsPage.title} — ${lang.pet.title}` }}
    </h1>
    <a
      data-print-back
      class="print:hidden inline-block mb-3 text-[12.5px] underline"
      href="/employee/labels/pets"
      >{{ lang.pageState.back }}</a
    >
    <div ref="labelsRef" class="">
      <pet-label v-for="pet in data" :key="pet.id" :model-value="pet" />
    </div>
  </div>
</template>

<script lang="ts">
export default {
  name: 'EmployeeLabelsPage'
}
</script>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import PetLabel from '../../components/pet/PetLabel.vue'
import { useLang } from '../../lang/index.js'
import { onBeforeRouteUpdate, useRoute } from 'vue-router'
import { useEmployeeGetPetLabelsQuery } from 'src/queries/employee/labels/pet'

const LABEL_WIDTH = (import.meta.env.VITE_LABEL_WIDTH || 62) - 1
const LABEL_HEIGHT = (import.meta.env.VITE_LABEL_HEIGHT || 100) - 1

const lang = useLang()
const route = useRoute()
const labelsRef = ref()
// const selectedPetIds = ref<number[]>([])
// if (Array.isArray(route.params.ids)) {
//   selectedPetIds.value = [...route.params.ids.map((id) => Number(id))]
// }
onBeforeRouteUpdate((to) => {
  if (to.params.ids && Array.isArray(to.params.ids)) {
    selectedPetIds.value = to.params.ids.map((val) => Number(val))
  }
})

const {
  pets: data,
  refetch: execute,
  ids: selectedPetIds
} = useEmployeeGetPetLabelsQuery()
if (Array.isArray(route.params.ids)) {
  selectedPetIds.value = route.params.ids.map((id) => Number(id))
}

// const { data, execute } = useQuery('employee.getPetsByIds', {
//   args: reactive({ ids: selectedPetIds }),
//   reactive: {
//     args: true
//   }
// })

onMounted(() => {
  if (route.params.ids) execute()
})
</script>

<style>
/* `@page` sizes the printed sheet, not an element: no utility styles it and no rule can carry a
   document-level at-rule. The label's size comes from the deployment's own env, so it cannot be a
   single app-level declaration either — two label routes state two different page sizes. */
@media print {
  @page {
    height: v-bind('LABEL_HEIGHT');
    width: v-bind('LABEL_WIDTH');
    margin: 0;
  }
}
</style>
