<template>
  <navigation-rail-fabs
    :show-sticky="showSticky"
    :bus-emits="busEmits"
    :icons="icons"
    type="add"
  />
</template>

<script lang="ts" setup>
import { NavigationRailFabs } from '@simsustech/quasar-components/md3'
import { ref } from 'vue'

// A layout renders its `fabs` slot twice — the mini rail and the page — so the component is told
// which placement this is; without it both copies draw the same #fabAdd.
defineProps<{ showSticky?: boolean }>()

const busEmits = ref({
  add: 'administrator-configuration-open-daycare-subscriptions-create-dialog'
})

const icons = ref({
  add: 'i-mdi-add',
  edit: 'i-mdi-edit'
})
</script>
