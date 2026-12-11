<template>
  <!-- Always rendered: a customer with no profile is exactly who needs the button most. It is
       disabled until the profile exists, and its label names the missing prerequisite. -->
  <navigation-rail-fabs
    :bus-emits="busEmits"
    :icons="icons"
    type="add"
    :disable="!customer"
    :add-label="addLabel"
    :seek-attention="!!customer && !contactPeople?.length"
  />
</template>

<script lang="ts" setup>
import { NavigationRailFabs } from '@simsustech/quasar-components/md3'
import { useAccountGetCustomerQuery } from 'src/queries/account/customer'
import { useAccountGetContactPeopleQuery } from 'src/queries/account/contactperson'
import { computed, onMounted, ref } from 'vue'
import { useLang } from 'src/lang/index.js'

const lang = useLang()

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

const addLabel = computed(() =>
  customer.value
    ? lang.value.pageState.create
    : lang.value.listPages.prerequisiteCustomer
)

onMounted(async () => {
  await executeCustomer()
  await executeContactPeople()
})
</script>
