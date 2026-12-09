<template>
  <!--
    Same frame as the pet labels: a head band that owns the print trigger, then the sheet. It had
    been a lone printer icon on the padding over a stack of labels, so the page never said what it
    was or how many labels it was about to print.
  -->
  <q-page class="q-page--flush">
    <page-header :title="lang.labelsBookings">
      <template #actions>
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

    <!-- These labels belong to the booking the desk opened them for, so an empty sheet is not a
         filter anyone can clear here. -->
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
      {{ lang.labelsPage.openBooking }}
    </div>

    <section-band v-else :title="lang.booking.title" :count="data.length">
      <!-- The well scrolls rather than clipping: a label is a fixed mm box drawn 1:1 (the print
           artefact, not this frame), so a narrow phone shows two columns of paper it can pan across. -->
      <div
        ref="labelsRef"
        class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 p-3 justify-items-center overflow-x-auto"
      >
        <booking-label
          v-for="booking in data"
          :key="booking.id"
          :model-value="booking"
          :width="LABEL_WIDTH"
          :height="LABEL_HEIGHT"
        />
      </div>
    </section-band>
  </q-page>
</template>

<script lang="ts">
export default {
  name: 'EmployeeBookingLabelsPage'
}
</script>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import BookingLabel from '../../../components/booking/BookingLabel.vue'
import PageHeader from '../../../components/shell/PageHeader.vue'
import PageState from '../../../components/States/PageState.vue'
import SectionBand from '../../../components/shell/SectionBand.vue'
import { useLang } from '../../../lang/index.js'
import { onBeforeRouteUpdate, useRoute, useRouter } from 'vue-router'
import { useEmployeeGetBookingLabelsQuery } from 'src/queries/employee/labels/booking'

const LABEL_WIDTH = import.meta.env.VITE_LABEL_WIDTH || 62
const LABEL_HEIGHT = import.meta.env.VITE_LABEL_HEIGHT || 62

const lang = useLang()
const route = useRoute()
const router = useRouter()

const labelsRef = ref()

onBeforeRouteUpdate((to) => {
  if (to.params.ids && Array.isArray(to.params.ids)) {
    selectedBookings.value = to.params.ids.map((val) => Number(val))
  }
})

const {
  bookings: data,
  refetch: execute,
  ids: selectedBookings,
  status,
  error
} = useEmployeeGetBookingLabelsQuery()
const failed = computed(() => status.value === 'error')
const errorMessage = computed(() =>
  error.value instanceof Error ? error.value.message : undefined
)
if (Array.isArray(route.params.ids)) {
  selectedBookings.value = route.params.ids.map((id) => Number(id))
}

const printLabels = async () => {
  router.push(`/print/bookings/${selectedBookings.value.join('/')}`)
  // let html2pdf = (element, opt) => {
  //   //
  // }
  // if (!import.meta.env.SSR) html2pdf = (await import('html2pdf.js')).default
  // var element = labelsRef.value.innerHTML
  // var opt = {
  //   margin: 1,
  //   filename: 'labels.pdf',
  //   image: { type: 'jpeg', quality: 0.98 },
  //   html2canvas: { scale: 1 },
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
