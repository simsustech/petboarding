<template>
  <q-list v-if="items.length > 0" separator>
    <q-item v-for="item in items" :key="item.to" clickable :to="item.to">
      <q-item-section class="min-w-0 grow">
        <q-item-label class="truncate" :title="item.label">{{
          item.label
        }}</q-item-label>
      </q-item-section>
      <q-item-section side class="shrink-0">
        <q-item-label class="text-[12px] text-[var(--q-on-surface-variant)]">
          {{ item.count }}
        </q-item-label>
      </q-item-section>
    </q-item>
  </q-list>
  <div v-else class="q-px-md q-py-md">
    <q-item-label class="text-[12px] text-[var(--q-on-surface-variant)]">
      {{ empty }}
    </q-item-label>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useLang } from '../../lang/index.js'
import { useAccountGetBookingsQuery } from 'src/queries/account/booking.js'
import { useAccountGetPetsQuery } from 'src/queries/account/pet.js'

defineProps<{ empty: string }>()

const lang = useLang()
const { bookings } = useAccountGetBookingsQuery()
const { pets } = useAccountGetPetsQuery()

const waitingForApproval = computed(
  () =>
    (bookings.value ?? []).filter(
      (booking) => booking.status?.status === 'pending'
    ).length
)

const petsToCheck = computed(
  () =>
    (pets.value ?? []).filter(
      (pet) =>
        pet.hasRequiredVaccinations === false ||
        pet.vaccinations?.every((vaccination) => vaccination.hasExpired)
    ).length
)

const items = computed(() => {
  const list: { to: string; label: string; count?: number }[] = []
  if (waitingForApproval.value > 0)
    list.push({
      to: '/account/bookings',
      label: lang.value.context.customerWaiting,
      count: waitingForApproval.value
    })
  if (petsToCheck.value > 0)
    list.push({
      to: '/account/pets',
      label: lang.value.context.customerVaccinations,
      count: petsToCheck.value
    })
  return list
})
</script>
