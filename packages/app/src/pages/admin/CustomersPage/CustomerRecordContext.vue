<template>
  <!--
    The second column of one customer's record: what the record itself does not show — the pets it
    holds and the bookings still open. A page contributes this body (the route names the component),
    which is what lets the column say something different per screen instead of the shell guessing.
  -->
  <div class="column">
    <template v-if="customer">
      <q-list v-if="pets.length" separator>
        <q-item
          v-for="pet in pets"
          :key="`pet-${pet.id}`"
          clickable
          :to="`/employee/pets/${pet.id}`"
        >
          <q-item-section avatar>
            <q-icon name="i-mdi-paw" />
          </q-item-section>
          <q-item-section>
            <q-item-label>{{ pet.name }}</q-item-label>
            <q-item-label
              class="text-[11.5px] text-[var(--q-on-surface-variant)]"
            >
              {{ lang.pet.title }}
            </q-item-label>
          </q-item-section>
        </q-item>
      </q-list>
      <div v-else class="q-px-md q-py-sm">
        <q-item-label class="text-[12px] text-[var(--q-on-surface-variant)]">
          {{ lang.listPages.emptyPets }}
        </q-item-label>
      </div>

      <q-item-label header tag="div" class="q-px-md q-pt-md q-pb-xs">
        {{ lang.booking.title }}
      </q-item-label>
      <q-list v-if="openBookings.length" separator>
        <q-item
          v-for="booking in openBookings"
          :key="`booking-${booking.id}`"
          clickable
          :to="`/employee/bookings/${booking.id}`"
        >
          <q-item-section>
            <q-item-label>{{ formatDate(booking.startDate) }}</q-item-label>
            <q-item-label
              class="text-[11.5px] text-[var(--q-on-surface-variant)]"
            >
              {{ booking.status }}
            </q-item-label>
          </q-item-section>
          <q-item-section side>
            <span class="font-mono text-[11px]">{{ booking.endDate }}</span>
          </q-item-section>
        </q-item>
      </q-list>
      <div v-else class="q-px-md q-py-sm">
        <q-item-label class="text-[12px] text-[var(--q-on-surface-variant)]">
          {{ lang.context.nothingNeedsYou }}
        </q-item-label>
      </div>
    </template>
    <div v-else class="q-px-md q-py-md">
      <q-item-label class="text-[12px] text-[var(--q-on-surface-variant)]">
        {{ lang.listPages.emptyCustomers }}
      </q-item-label>
    </div>
  </div>
</template>

<script lang="ts">
export default {
  name: 'AdminCustomerRecordContext'
}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useLang } from '../../../lang/index.js'
import { formatDate } from '../../../tools.js'
import { useAdminGetCustomerQuery } from 'src/queries/admin/customer.js'

const lang = useLang()
const route = useRoute()

const { customer, customerId } = useAdminGetCustomerQuery()
customerId.value = Number(route.params.id) || null

const pets = computed(() => customer.value?.pets ?? [])
// A booking is open while it is not finished: the record's column is the work left, not its history.
const openBookings = computed(() =>
  (customer.value?.bookings ?? []).filter(
    (booking) =>
      booking.status !== 'REJECTED' &&
      booking.status !== 'CANCELLED' &&
      booking.endDate >= new Date().toISOString().slice(0, 10)
  )
)
</script>
