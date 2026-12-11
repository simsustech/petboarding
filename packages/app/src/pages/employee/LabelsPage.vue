<template>
  <!--
    The labels hub. It was a bare `<router-view>` wrapper, so `/employee/labels` said nothing at all —
    the two label sheets were reachable only by remembering which child route to type. A hub names the
    two artefacts a person can print and sends them to the sheet they print.

    A child route is a sheet that renders its own head band, so the hub renders only on its own path:
    two head bands on one URL would be two h1s.
  -->
  <q-page v-if="isHub" class="q-page--flush">
    <page-header :title="lang.labelsPage.title" :context="lang.employee" />

    <section-band :title="lang.labelsPage.title" :count="destinations.length">
      <q-list separator>
        <q-item
          v-for="destination in destinations"
          :key="destination.to"
          :to="destination.to"
          clickable
        >
          <q-item-section avatar>
            <q-icon :name="destination.icon" />
          </q-item-section>
          <q-item-section>
            <q-item-label>{{ destination.label }}</q-item-label>
            <q-item-label
              class="text-[12.5px] text-[var(--q-on-surface-variant)]"
            >
              {{ destination.context }}
            </q-item-label>
          </q-item-section>
          <q-item-section side>
            <span
              class="font-mono text-[10.5px] text-[var(--q-on-surface-variant)]"
              >{{ lang.open }}</span
            >
          </q-item-section>
        </q-item>
      </q-list>
    </section-band>
  </q-page>
  <router-view v-else />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import PageHeader from '../../components/shell/PageHeader.vue'
import SectionBand from '../../components/shell/SectionBand.vue'
import { useLang } from '../../lang/index.js'

const lang = useLang()
const route = useRoute()

// The hub is this route alone: `pets/:ids*` and `bookings/:ids*` are its children and each renders
// its own head band, so a matched child means the page is the sheet, not the hub.
const HUB_PATH = '/employee/labels'
const isHub = computed(() => route.path.replace(/\/+$/, '') === HUB_PATH)

// Each destination names the artefact it prints: the row's second line is the sheet's own instruction,
// so a destination says what a person gets rather than repeating the word "labels".
const destinations = computed(() => [
  {
    to: '/employee/labels/pets',
    icon: 'i-mdi-paw',
    label: lang.value.labels,
    context: lang.value.labelsPage.choosePets
  },
  {
    to: '/employee/labels/bookings',
    icon: 'i-mdi-calendar',
    label: lang.value.labelsBookings,
    context: lang.value.labelsPage.openBooking
  }
])
</script>
