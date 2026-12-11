<template>
  <!-- The back office's destinations. They were eight hand-written list items on a card, four of them
       carrying a `q-badge` for a count — a badge is a notification, not a number you read — and six of
       them naming a route with no word for what opening it does. Each row now carries its count in
       mono where it applies and states its state in a word. -->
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
        <div class="row no-wrap items-center gap-3">
          <span
            v-if="destination.count && destination.count > 0"
            class="font-mono text-[12px] text-[var(--q-on-surface)]"
            >{{ destination.count }}</span
          >
          <span
            class="font-mono text-[10.5px] text-[var(--q-on-surface-variant)]"
            >{{ lang.open }}</span
          >
        </div>
      </q-item-section>
    </q-item>
  </q-list>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useLang } from '../../lang/index.js'

interface Props {
  numberOfPendingBookings?: number
  numberOfPendingDaycareDates?: number
}

const props = defineProps<Props>()
const lang = useLang()

// A destination's count is the queue behind it, and it is shown only when there is one: a `0` beside
// "Bookings" is a number the reader has to dismiss on every look.
const destinations = computed(() => [
  {
    to: '/admin/financial',
    icon: 'i-mdi-finance',
    label: lang.value.financial.title
  },
  {
    to: '/admin/accounts',
    icon: 'i-mdi-people',
    label: lang.value.accounts.title
  },
  {
    to: '/admin/bookings',
    icon: 'i-mdi-calendar',
    label: lang.value.booking.title,
    count: props.numberOfPendingBookings
  },
  {
    to: '/admin/daycare',
    icon: 'i-mdi-events',
    label: lang.value.daycare.title,
    count: props.numberOfPendingDaycareDates
  },
  {
    to: '/admin/occupancy',
    icon: 'i-mdi-widgets',
    label: lang.value.occupancy.title
  },
  {
    to: '/admin/announcements',
    icon: 'i-mdi-announcement',
    label: lang.value.announcement.title
  },
  {
    to: '/admin/periods',
    icon: 'i-mdi-date-range',
    label: lang.value.period.title
  },
  {
    to: '/admin/configuration',
    icon: 'i-mdi-cog',
    label: lang.value.configuration.title
  }
])
</script>
