<template>
  <!--
    Buildings is the default configuration screen — the shape the other seven are copies of. The
    frame (head band, states, band, pager) lives in `ResourceScreen`; the dialogs and the list stay
    here because they are the entity's own.
  -->
  <resource-screen
    :title="lang.building.title"
    :context="lang.configuration.title"
    :count="total"
    :page="page"
    :rows-per-page="rowsPerPage"
    :total="total"
    :loading="isLoading"
    :error="errorMessage"
    :create-label="lang.add"
    @create="openCreateDialog"
    @retry="execute"
    @update:page="setPage"
  >
    <buildings-list
      v-if="buildings?.length"
      :model-value="buildings"
      show-edit-button
      show-delete-button
      @update="openUpdateBuildingDialog"
      @delete="openDeleteBuildingDialog"
    />
    <div
      v-else
      class="px-3 py-6 text-center text-[13px] text-on-surface-variant"
    >
      {{ lang.listPages.noResults }}
    </div>
  </resource-screen>

  <responsive-dialog
    ref="createBuildingDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="create"
  >
    <building-form ref="createBuildingFormRef" @submit="createBuilding" />
  </responsive-dialog>
  <responsive-dialog
    ref="updateBuildingDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="update"
  >
    <building-form ref="updateBuildingFormRef" @submit="updateBuilding" />
  </responsive-dialog>
</template>

<script lang="ts">
export default {
  name: 'AdminBuildingsPage'
}
</script>

<script setup lang="ts">
import { computed, inject, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { useLang } from '../../../../lang/index.js'
import { announce } from '../../../../announce.js'
import { ResponsiveDialog } from '@simsustech/quasar-components'
import type { Building } from '@petboarding/api/zod'
import BuildingForm from '../../../../components/building/BuildingForm.vue'
import BuildingsList from '../../../../components/building/BuildingsList.vue'
import ResourceScreen from '../../../../components/shell/ResourceScreen.vue'
import { useQuasar } from 'quasar'
import { EventBus } from 'quasar'
import {
  useConfigurationCreateBuildingMutation,
  useConfigurationDeleteBuildingMutation,
  useConfigurationUpdateBuildingMutation
} from 'src/mutations/configuration/building.js'
import { useConfigurationGetBuildingsPaginatedQuery } from 'src/queries/configuration/building.js'

const BUS_KEY = 'administrator-configuration-open-buildings-create-dialog'

const lang = useLang()
const $q = useQuasar()

const createBuildingDialogRef = ref<InstanceType<typeof ResponsiveDialog>>()
const createBuildingFormRef = ref<InstanceType<typeof BuildingForm>>()
const openCreateDialog = () => {
  createBuildingDialogRef.value?.functions.open()
}

// The rail's FAB emits on the bus; the page is still mounted when the route changes, so a listener
// that is never removed answers a second page's FAB with this page's dialog.
const bus = inject<EventBus>('bus')!
const openFromBus = () => openCreateDialog()
bus.on(BUS_KEY, openFromBus)
onUnmounted(() => bus.off(BUS_KEY, openFromBus))

const {
  buildings,
  refetch: execute,
  isLoading,
  error,
  page,
  rowsPerPage
} = useConfigurationGetBuildingsPaginatedQuery()
const total = computed(() => buildings.value?.at(0)?.total || 0)
const setPage = (value: number) => {
  page.value = value
}
const errorMessage = computed(
  () => (error.value as Error | null)?.message ?? undefined
)

const { mutateAsync: createBuildingMutation } =
  useConfigurationCreateBuildingMutation()
const { mutateAsync: updateBuildingMutation } =
  useConfigurationUpdateBuildingMutation()
const { mutateAsync: deleteBuildingMutation } =
  useConfigurationDeleteBuildingMutation()

const create: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = async ({ done }) => {
  const afterCreate = (success?: boolean) => {
    done(success)
    execute()
  }
  createBuildingFormRef.value?.functions.submit({ done: afterCreate })
}

const createBuilding: InstanceType<
  typeof BuildingForm
>['$props']['onSubmit'] = async ({ data, done }) => {
  try {
    await createBuildingMutation(data)
    done(true)
    await execute()
    announce(lang.value.announce.saved)
  } catch (e) {
    done(false)
  }
}

const updateBuildingDialogRef = ref<typeof ResponsiveDialog>()
const updateBuildingFormRef = ref<typeof BuildingForm>()

const openUpdateBuildingDialog = ({ data }: { data: Building }) => {
  updateBuildingDialogRef.value?.functions.open()
  nextTick(() => {
    updateBuildingFormRef.value?.functions.setValue(data)
  })
}

const update: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = async ({ done }) => {
  const afterUpdate = (success?: boolean) => {
    done(success)
    execute()
  }
  updateBuildingFormRef.value?.functions.submit({ done: afterUpdate })
}

const updateBuilding: InstanceType<
  typeof BuildingForm
>['$props']['onSubmit'] = async ({ data, done }) => {
  try {
    await updateBuildingMutation(data)
    done(true)
    await execute()
    announce(lang.value.announce.saved)
  } catch (e) {
    done(false)
  }
}

const openDeleteBuildingDialog = ({ data }: { data: Building }) => {
  $q.dialog({
    html: true,
    cancel: true,
    message: `${lang.value.building.messages.verifyDeletion}<br />
    ${lang.value.building.fields.name}: ${data.name}<br />
    ${lang.value.building.fields.location}: ${data.location}
    `
  }).onOk(async () => {
    try {
      await deleteBuildingMutation({ id: data.id })
      await execute()
      announce(lang.value.announce.deleted)
    } catch (e) {
      console.error(e)
    }
  })
}

onMounted(async () => {
  execute()
})
</script>
