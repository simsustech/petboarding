<template>
  <!-- The front desk's destinations. It was a list with two levels: the label sheets sat inset under
       Pets, so a row's indentation carried the only hint that it belonged to that row. The sheets are
       their own destination now (`/employee/labels`, which names both), and every row states its
       state in a word. -->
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
      </q-item-section>
      <q-item-section side>
        <span
          class="font-mono text-[10.5px] text-[var(--q-on-surface-variant)]"
          >{{ lang.open }}</span
        >
      </q-item-section>
    </q-item>
  </q-list>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useLang } from '../../lang/index.js'

const lang = useLang()

const destinations = computed(() => [
  {
    to: '/employee/overview',
    icon: 'i-mdi-calendar-today',
    label: lang.value.dayOverview
  },
  {
    to: '/employee/agenda',
    icon: 'i-mdi-calendar-month',
    label: lang.value.agenda.title
  },
  {
    to: '/employee/kennellayout',
    icon: 'i-mdi-housing-estate',
    label: lang.value.kennellayout.title
  },
  {
    to: '/employee/customers',
    icon: 'i-mdi-people',
    label: lang.value.customers
  },
  { to: '/employee/pets', icon: 'i-mdi-paw', label: lang.value.pet.title },
  { to: '/employee/labels', icon: 'i-mdi-tag', label: lang.value.labels }
])
</script>
