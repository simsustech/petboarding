<template>
  <navigation-rail-fabs
    :show-sticky="showSticky"
    v-if="pets?.length"
    :bus-emits="busEmits"
    :icons="icons"
    type="add"
    :seek-attention="!bookings?.length"
  />
</template>

<script lang="ts" setup>
import { NavigationRailFabs } from '@simsustech/quasar-components/md3'
import { onMounted, ref } from 'vue'
import { useAccountGetPetsQuery } from 'src/queries/account/pet.js'
import { useAccountGetBookingsQuery } from 'src/queries/account/booking.js'

// A layout renders its `fabs` slot twice — the mini rail and the page — so the component is told
// which placement this is; without it both copies draw the same #fabAdd.
defineProps<{ showSticky?: boolean }>()

const busEmits = ref({
  add: 'account-open-bookings-create-dialog'
})

const icons = ref({
  add: 'i-mdi-add',
  edit: 'i-mdi-edit'
})

const { pets, refetch: executePets } = useAccountGetPetsQuery()
const { bookings, refetch: executeBookings } = useAccountGetBookingsQuery()

onMounted(async () => {
  await executePets()
  await executeBookings()
})
</script>
