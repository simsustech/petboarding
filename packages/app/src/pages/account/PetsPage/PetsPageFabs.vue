<template>
  <!-- A pet hangs off the customer's own profile, not off a contact person: the create action is
       offered even when that list is empty, which is the first-use case. -->
  <navigation-rail-fabs
    :bus-emits="busEmits"
    :icons="icons"
    type="add"
    :add-label="lang.pageState.create"
    :seek-attention="!pets?.length"
  />
</template>

<script lang="ts" setup>
import { NavigationRailFabs } from '@simsustech/quasar-components/md3'
import { onMounted, ref } from 'vue'
import { useLang } from 'src/lang/index.js'
import { useAccountGetPetsQuery } from 'src/queries/account/pet.js'

const lang = useLang()

const busEmits = ref({
  add: 'account-open-pets-create-dialog'
})

const icons = ref({
  add: 'i-mdi-add',
  edit: 'i-mdi-edit'
})

const { pets, refetch: executePets } = useAccountGetPetsQuery()

onMounted(async () => {
  await executePets()
})
</script>
