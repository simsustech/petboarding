<template>
  <!-- Always rendered: a customer with no contact people is exactly who needs the button most.
       It is disabled until there is a contact person to attach the pet to, and its label names
       the prerequisite. -->
  <navigation-rail-fabs
    :bus-emits="busEmits"
    :icons="icons"
    type="add"
    :disable="!contactPeople?.length"
    :add-label="addLabel"
    :seek-attention="!!contactPeople?.length && !pets?.length"
  />
</template>

<script lang="ts" setup>
import { NavigationRailFabs } from '@simsustech/quasar-components/md3'
import { useAccountGetContactPeopleQuery } from 'src/queries/account/contactperson'
import { useAccountGetPetsQuery } from 'src/queries/account/pet.js'
import { computed, onMounted, ref } from 'vue'
import { useLang } from 'src/lang/index.js'

const lang = useLang()

const busEmits = ref({
  add: 'account-open-pets-create-dialog'
})

const icons = ref({
  add: 'i-mdi-add',
  edit: 'i-mdi-edit'
})

const { contactPeople, refetch: executeContactPeople } =
  useAccountGetContactPeopleQuery()
const { pets, refetch: executePets } = useAccountGetPetsQuery()

const addLabel = computed(() =>
  contactPeople.value?.length
    ? lang.value.pageState.create
    : lang.value.listPages.prerequisiteContactPerson
)

onMounted(async () => {
  await executeContactPeople()
  await executePets()
})
</script>
