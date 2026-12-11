<template>
  <!-- Always rendered: a customer with no pets is exactly who needs the button most. It is
       disabled until there is a pet to plan days for, and its label names the prerequisite. -->
  <navigation-rail-fabs
    :bus-emits="busEmits"
    :icons="icons"
    type="add"
    :disable="!pets?.length"
    :add-label="addLabel"
    :seek-attention="!!pets?.length && !daycareDates?.length"
  />
</template>

<script lang="ts" setup>
import { NavigationRailFabs } from '@simsustech/quasar-components/md3'
import { computed, onMounted, ref } from 'vue'
import { useLang } from 'src/lang/index.js'
import { useAccountGetPetsQuery } from 'src/queries/account/pet.js'
import { useAccountGetDaycareDatesQuery } from 'src/queries/account/daycare.js'

const lang = useLang()

const busEmits = ref({
  add: 'account-open-daycare-create-dialog'
})

const icons = ref({
  add: 'i-mdi-add',
  edit: 'i-mdi-edit'
})

const { pets, refetch: executePets } = useAccountGetPetsQuery()
const { data: daycareDates, refetch: executeDaycareDates } =
  useAccountGetDaycareDatesQuery()

const addLabel = computed(() =>
  pets.value?.length
    ? lang.value.pageState.create
    : lang.value.listPages.prerequisitePets
)

onMounted(async () => {
  await executePets()
  await executeDaycareDates()
})
</script>
