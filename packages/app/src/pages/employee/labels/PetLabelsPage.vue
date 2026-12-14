<template>
  <!--
    The page is a sheet, not a form: the head band owns the picker and the print trigger, and what
    follows is the page of labels the front desk cuts up. It had been a bare toolbar on the padding
    over a stack of labels, which read as a list rather than as the sheet it becomes on paper.
  -->
  <q-page class="q-page--flush">
    <page-header :title="lang.labelsPage.title">
      <template #actions>
        <pet-select
          class="w-72"
          outlined
          dense
          hide-bottom-space
          :model-value="picked"
          multiple
          clearable
          @update:model-value="setParam"
        >
          <template #prepend><q-icon name="i-mdi-search" /></template>
        </pet-select>
        <q-btn
          flat
          dense
          no-caps
          icon="i-mdi-printer"
          :label="lang.labelsPage.print"
          @click="printLabels"
        />
      </template>
    </page-header>

    <!-- Nothing selected yet: the page is a picker, so it says so instead of showing an empty sheet. -->
    <!-- A failed request is a page-level fact: an empty sheet would read as "nothing selected". -->
    <page-state
      v-if="failed"
      state="error"
      :error="errorMessage"
      @retry="execute"
    />
    <div
      v-else-if="!data?.length"
      class="q-px-6 py-10 text-center text-[12.5px] text-[var(--q-on-surface-variant)]"
    >
      {{ lang.labelsPage.choosePets }}
    </div>

    <section-band v-else :title="lang.pet.title" :count="data.length">
      <!-- The well scrolls rather than clipping: a label is a 58mm box drawn 1:1 (the print artefact,
           not this frame), so a narrow phone shows two columns of paper it can pan across. -->
      <div
        ref="labelsRef"
        class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 p-3 justify-items-center overflow-x-auto"
      >
        <pet-label v-for="pet in data" :key="pet.id" :model-value="pet" />
      </div>
    </section-band>
  </q-page>
</template>

<script lang="ts">
export default {
  name: 'EmployeeLabelsPage'
}
</script>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import PetLabel from '../../../components/pet/PetLabel.vue'
import PageHeader from '../../../components/shell/PageHeader.vue'
import PageState from '../../../components/States/PageState.vue'
import SectionBand from '../../../components/shell/SectionBand.vue'
import { useLang } from '../../../lang/index.js'
import { onBeforeRouteUpdate, useRoute, useRouter } from 'vue-router'
import { useEmployeeGetPetLabelsQuery } from 'src/queries/employee/labels/pet'

const lang = useLang()
const route = useRoute()
const router = useRouter()
const labelsRef = ref()

/**
 * The picked pets, kept by the page rather than by the picker.
 *
 * The route is the selection (`/employee/labels/pets/2/3`), but a `multiple` picker answers with
 * its own model, which is empty again after each navigation — so the second pick replaced the
 * first and the sheet kept one label however many pets a person chose. `picked` follows the route
 * (initial value, `onBeforeRouteUpdate`, and after `router.push`), and the picker reads it back.
 */
const routeIds = () =>
  Array.isArray(route.params.ids)
    ? route.params.ids.map((id) => Number(id))
    : []
const picked = ref<number[]>(routeIds())

onBeforeRouteUpdate((to) => {
  if (Array.isArray(to.params.ids)) {
    picked.value = to.params.ids.map((val) => Number(val))
    selectedPetIds.value = picked.value
  }
})

/**
 * A picker answer is a change against `picked`: additions are merged in, and an id `picked` holds
 * that the answer no longer does is the one being removed (the control is `clearable`).
 */
const setParam = (ids: number | number[] | null) => {
  const answered = Array.isArray(ids) ? ids.map(Number) : []
  const removed = picked.value.filter((id) => !answered.includes(id))
  const next = removed.length
    ? picked.value.filter((id) => !removed.includes(id))
    : [...new Set([...picked.value, ...answered])]
  picked.value = next
  selectedPetIds.value = next
  router.push({ params: { ids: next.length ? next : undefined } })
}

const {
  pets: data,
  refetch: execute,
  ids: selectedPetIds,
  status,
  error
} = useEmployeeGetPetLabelsQuery()
// The query is the request; `picked` is the selection. Both follow the route — the query reads its
// own `ids` ref, so it has to be told as well.
selectedPetIds.value = picked.value
// The composable hands back the query's own state, so a failure is readable here rather than silent.
const failed = computed(() => status.value === 'error')
const errorMessage = computed(() =>
  error.value instanceof Error ? error.value.message : undefined
)

const printLabels = async () => {
  router.push({
    path: `/print/pets/${picked.value.join('/')}`
  })
  // let html2pdf = (element, opt) => {
  //   //
  // }
  // if (!import.meta.env.SSR) html2pdf = (await import('html2pdf.js')).default
  // var element = labelsRef.value.innerHTML
  // var opt = {
  //   margin: 1,
  //   filename: 'labels.pdf',
  //   image: { type: 'jpeg', quality: 0.98 },
  //   html2canvas: { scale: 1.8 },
  //   jsPDF: {
  //     unit: 'mm',
  //     format: [LABEL_WIDTH, LABEL_HEIGHT + 4],
  //     orientation: 'portrait'
  //   },
  //   pagebreak: { after: '.label' }
  // }
  // html2pdf(element, opt)
}

onMounted(() => {
  if (route.params.ids) execute()
})
</script>
