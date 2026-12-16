<template>
  <div class="p-1em print:p-0">
    <!-- The screen gets a title and a way back; the label stack is the sheet and starts exactly
         where it always did, because everything above it is `print:hidden`. -->
    <h1 class="print:hidden text-[19px] font-600 mb-1">
      {{ `${lang.labelsPage.title} — ${lang.booking.title}` }}
    </h1>
    <a
      data-print-back
      class="print:hidden inline-block mb-3 text-[12.5px] underline"
      href="/employee/labels/bookings"
      >{{ lang.pageState.back }}</a
    >
    <booking-label
      v-for="booking in data"
      :key="booking.id"
      :model-value="booking"
      :width="LABEL_WIDTH"
      :height="LABEL_HEIGHT"
    />
  </div>
</template>

<script lang="ts">
export default {
  name: 'PrintBookingLabelsPage'
}
</script>

<script setup lang="ts">
import { onMounted } from 'vue'
import BookingLabel from '../../components/booking/BookingLabel.vue'
import { useLang } from '../../lang/index.js'
import { onBeforeRouteUpdate, useRoute } from 'vue-router'
import { useEmployeeGetBookingLabelsQuery } from 'src/queries/employee/labels/booking'

const LABEL_WIDTH = (import.meta.env.VITE_LABEL_WIDTH || 62) - 4
const LABEL_HEIGHT = (import.meta.env.VITE_LABEL_HEIGHT || 62) - 4

const lang = useLang()
const route = useRoute()

// const selectedBookings = ref<number[]>([])
// if (Array.isArray(route.params.ids)) {
//   selectedBookings.value = [...route.params.ids.map((id) => Number(id))]
// }
onBeforeRouteUpdate((to) => {
  if (to.params.ids && Array.isArray(to.params.ids)) {
    selectedBookings.value = to.params.ids.map((val) => Number(val))
  }
})

const {
  bookings: data,
  refetch: execute,
  ids: selectedBookings
} = useEmployeeGetBookingLabelsQuery()
if (Array.isArray(route.params.ids)) {
  selectedBookings.value = route.params.ids.map((id) => Number(id))
}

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
