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
    <!-- No ids in the route means the desk has not picked a booking yet: the page lists the ones it
         may label and lets a person choose, instead of a sentence that names another page. -->
    <section-band
      v-else-if="!data?.length && !selectedBookings.length"
      :title="lang.booking.title"
      :count="bookings?.length"
    >
      <q-list separator data-testid="label-bookings-chooser">
        <q-item v-if="!bookings?.length">
          <q-item-section>
            <q-item-label
              class="text-[12.5px] text-[var(--q-on-surface-variant)]"
            >
              {{ lang.listPages.emptyBookings }}
            </q-item-label>
          </q-item-section>
        </q-item>
        <q-item
          v-for="booking in bookings"
          :key="booking.id"
          clickable
          tag="label"
        >
          <q-item-section side top>
            <q-checkbox
              v-model="selected"
              :val="booking.id"
              :data-testid="`label-booking-${booking.id}`"
            />
          </q-item-section>
          <q-item-section>
            <q-item-label>
              {{ booking.customer?.firstName }}
              {{ booking.customer?.lastName }}
            </q-item-label>
            <q-item-label
              class="text-[11.5px] text-[var(--q-on-surface-variant)]"
            >
              {{ booking.startDate }} → {{ booking.endDate }}
            </q-item-label>
          </q-item-section>
          <q-item-section side>
            <span class="font-mono text-[11px]">{{
              booking.pets?.length ?? 0
            }}</span>
          </q-item-section>
        </q-item>
      </q-list>
      <template #actions>
        <q-btn
          outline
          no-caps
          data-testid="print-selected-labels"
          :disable="!selected.length"
          :label="lang.labelsPage.print"
          @click="printSelected"
        />
      </template>
    </section-band>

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
import { useEmployeeGetBookingsQuery } from 'src/queries/employee/booking.js'

const LABEL_WIDTH = import.meta.env.VITE_LABEL_WIDTH || 62
const LABEL_HEIGHT = import.meta.env.VITE_LABEL_HEIGHT || 62

const lang = useLang()
/** The bookings this desk may pick from, and the ones it picked: the sheet is their ids. */
const { bookings } = useEmployeeGetBookingsQuery()
const selected = ref<number[]>([])
const printSelected = () => {
  if (!selected.value.length) return
  router.push(`/print/bookings/${selected.value.join('/')}`)
}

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
