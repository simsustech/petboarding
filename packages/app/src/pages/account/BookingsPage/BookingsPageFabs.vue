<template>
  <!-- Always rendered: a customer with no pets is exactly who needs the button most. It is
       disabled until there is a pet to book, and its label says which prerequisite is missing
       so the reason reaches a screen reader too. -->
  <navigation-rail-fabs
    :bus-emits="busEmits"
    :icons="icons"
    type="add"
    :disable="!pets?.length"
    :add-label="addLabel"
    :seek-attention="!!pets?.length && !bookings?.length"
  />
</template>

<script lang="ts" setup>
import { NavigationRailFabs } from '@simsustech/quasar-components/md3'
import { computed, onMounted, ref } from 'vue'
import { useLang } from 'src/lang/index.js'
import { useAccountGetPetsQuery } from 'src/queries/account/pet.js'
import { useAccountGetBookingsQuery } from 'src/queries/account/booking.js'

const lang = useLang()

const busEmits = ref({
  add: 'account-open-bookings-create-dialog'
})

const icons = ref({
  add: 'i-mdi-add',
  edit: 'i-mdi-edit'
})

const { pets, refetch: executePets } = useAccountGetPetsQuery()
const { bookings, refetch: executeBookings } = useAccountGetBookingsQuery()

const addLabel = computed(() =>
  pets.value?.length
    ? lang.value.pageState.create
    : lang.value.listPages.prerequisitePets
)

onMounted(async () => {
  await executePets()
  await executeBookings()
})
</script>
