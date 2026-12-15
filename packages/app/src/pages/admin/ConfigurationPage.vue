<template>
  <!-- The configuration hub: one head band, then one band of destinations. It was a padded page
       with a four-column menu card and no heading, so the route said nothing about where it is.
       Each row carries the word for its state — `Open` — because a destination row that shows no
       consequence of clicking it reads as a label, not a control. -->
  <q-page class="q-page--flush">
    <page-header
      :title="lang.configuration.title"
      :context="lang.administrator"
    >
      <template #filters>
        <q-input
          v-model="searchPhrase"
          outlined
          dense
          hide-bottom-space
          clearable
          class="w-72"
          data-testid="configuration-search"
          :label="lang.search"
        >
          <template #prepend><q-icon name="i-mdi-search" /></template>
        </q-input>
      </template>
    </page-header>

    <section-band
      :title="lang.configuration.title"
      :count="visibleDestinations.length"
    >
      <q-list separator>
        <q-item
          v-for="destination in visibleDestinations"
          :key="destination.to"
          :to="destination.to"
          clickable
        >
          <q-item-section avatar>
            <q-icon :name="destination.icon" />
          </q-item-section>
          <q-item-section>
            <q-item-label>{{ destination.label }}</q-item-label>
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
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import PageHeader from '../../components/shell/PageHeader.vue'
import SectionBand from '../../components/shell/SectionBand.vue'
import { useLang } from '../../lang/index.js'

const lang = useLang()
// A hub of a dozen tables is a page you scroll; three letters of a label is how you find one. The
// count in the band's title is the filtered count, so it never promises rows the list omits.
const searchPhrase = ref('')

// The hub's destinations are the configuration tables this role may open. Each row is a route and
// a label from the entity's own namespace, so a renamed table renames its row here too.
const destinations = computed(() => [
  {
    to: '/admin/configuration/buildings',
    icon: 'i-mdi-building',
    label: lang.value.building.title
  },
  {
    to: '/admin/configuration/kennels',
    icon: 'i-mdi-housing-estate',
    label: lang.value.kennel.title
  },
  {
    to: '/admin/configuration/categories',
    icon: 'i-mdi-category',
    label: lang.value.category.title
  },
  {
    to: '/admin/configuration/openingtimes',
    icon: 'i-mdi-access-time',
    label: lang.value.openingTimes.title
  },
  {
    to: '/admin/configuration/services',
    icon: 'i-mdi-dog-service',
    label: lang.value.service.title
  },
  {
    to: '/admin/configuration/daycaresubscriptions',
    icon: 'i-mdi-events',
    label: lang.value.daycareSubscription.title
  },
  {
    to: '/admin/configuration/vacations',
    icon: 'i-mdi-events',
    label: lang.value.vacation.title
  },
  {
    to: '/admin/configuration/documents',
    icon: 'i-mdi-document',
    label: lang.value.configuration.documents
  },
  {
    to: '/admin/configuration/integrations',
    icon: 'i-mdi-external-link',
    label: lang.value.configuration.integrations
  }
])

/** The destinations a typed phrase matches, by their own labels: the list is the answer. */
const visibleDestinations = computed(() => {
  const phrase = searchPhrase.value.trim().toLowerCase()
  if (!phrase) return destinations.value
  return destinations.value.filter((destination) =>
    destination.label.toLowerCase().includes(phrase)
  )
})
</script>
