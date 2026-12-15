<template>
  <navigation-rail-fabs
    :show-sticky="showSticky"
    v-if="customer"
    :bus-emits="busEmits"
    :icons="icons"
    type="add"
    :seek-attention="!contactPeople?.length"
  />
</template>

<script lang="ts" setup>
import { NavigationRailFabs } from '@simsustech/quasar-components/md3'
import { useAccountGetCustomerQuery } from 'src/queries/account/customer'
import { useAccountGetContactPeopleQuery } from 'src/queries/account/contactperson'
import { onMounted, ref } from 'vue'

// A layout renders its `fabs` slot twice — the mini rail and the page — so the component is told
// which placement this is; without it both copies draw the same #fabAdd.
defineProps<{ showSticky?: boolean }>()

const busEmits = ref({
  add: 'account-open-contact-people-create-dialog'
})

const icons = ref({
  add: 'i-mdi-add',
  edit: 'i-mdi-edit'
})

const { customer, refetch: executeCustomer } = useAccountGetCustomerQuery()
const { contactPeople, refetch: executeContactPeople } =
  useAccountGetContactPeopleQuery()

onMounted(async () => {
  await executeCustomer()
  await executeContactPeople()
})
</script>
