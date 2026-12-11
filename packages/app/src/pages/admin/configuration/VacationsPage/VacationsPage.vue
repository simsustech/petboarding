<template>
  <!-- One frame for every configuration screen: head band, states, one ruled band, pager. -->
  <resource-screen
    :title="lang.vacation.title"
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
    <vacations-list
      v-if="vacations?.length"
      :model-value="vacations"
      show-edit-button
      show-delete-button
      @update="openUpdateVacationDialog"
      @delete="openDeleteVacationDialog"
    />
    <div
      v-else
      class="px-3 py-6 text-center text-[13px] text-on-surface-variant"
    >
      {{ lang.listPages.noResults }}
    </div>
  </resource-screen>
  <responsive-dialog
    ref="createVacationDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="create"
  >
    <vacation-form ref="createVacationFormRef" @submit="createVacation" />
  </responsive-dialog>
  <responsive-dialog
    ref="updateVacationDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="update"
  >
    <vacation-form ref="updateVacationFormRef" @submit="updateVacation" />
  </responsive-dialog>
</template>

<script lang="ts">
export default {
  name: 'AdminVacationsPage'
}
</script>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { useLang } from '../../../../lang/index.js'
import { announce } from '../../../../announce.js'
import { ResponsiveDialog } from '@simsustech/quasar-components'
import ResourceScreen from '../../../../components/shell/ResourceScreen.vue'
import VacationForm from '../../../../components/vacation/VacationForm.vue'
import VacationsList from '../../../../components/vacation/VacationsList.vue'
import { useQuasar } from 'quasar'

import { EventBus } from 'quasar'
import { inject } from 'vue'
import { useConfigurationGetVacationsQuery } from '../../../../queries/configuration/vacation.js'
import {
  useConfigurationCreateVacationMutation,
  useConfigurationDeleteVacationMutation,
  useConfigurationUpdateVacationMutation
} from 'src/mutations/configuration/vacation.js'

const bus = inject<EventBus>('bus')!
const openFromBus = () => openCreateDialog()
bus.on('administrator-configuration-open-vacations-create-dialog', openFromBus)
// A listener that outlives its page answers a second page's FAB with this page's dialog.
onUnmounted(() =>
  bus.off(
    'administrator-configuration-open-vacations-create-dialog',
    openFromBus
  )
)

const {
  vacations,
  refetch: execute,
  isLoading,
  error,
  page,
  rowsPerPage
} = useConfigurationGetVacationsQuery()
const total = computed(() => vacations.value?.at(0)?.total || 0)
const setPage = (value: number) => {
  page.value = value
}
const errorMessage = computed(
  () => (error.value as Error | null)?.message ?? undefined
)
const { mutateAsync: createVacationMutation } =
  useConfigurationCreateVacationMutation()
const { mutateAsync: updateVacationMutation } =
  useConfigurationUpdateVacationMutation()
const { mutateAsync: deleteVacationMutation } =
  useConfigurationDeleteVacationMutation()

interface VacationData {
  id?: number
  name: string
  startDate: string
  endDate: string
}

const lang = useLang()
const $q = useQuasar()
const createVacationDialogRef = ref<InstanceType<typeof ResponsiveDialog>>()
const createVacationFormRef = ref<InstanceType<typeof VacationForm>>()
const openCreateDialog = () => {
  createVacationDialogRef.value?.functions.open()
}

const create: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = async ({ done }) => {
  const afterCreate = (success?: boolean) => {
    done(success)
    execute()
  }
  createVacationFormRef.value?.functions.submit({ done: afterCreate })
}

const createVacation: InstanceType<
  typeof VacationForm
>['$props']['onSubmit'] = async ({ data, done }) => {
  try {
    await createVacationMutation(data)
    done(true)
    await execute()
    announce(lang.value.announce.saved)
  } catch (e) {
    done(false)
  }
}

const updateVacationDialogRef = ref<typeof ResponsiveDialog>()
const updateVacationFormRef = ref<typeof VacationForm>()

const openUpdateVacationDialog = ({ data }: { data: VacationData }) => {
  updateVacationDialogRef.value?.functions.open()
  nextTick(() => {
    updateVacationFormRef.value?.functions.setValue(data)
  })
}

const update: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = async ({ done }) => {
  const afterUpdate = (success?: boolean) => {
    done(success)
    execute()
  }
  updateVacationFormRef.value?.functions.submit({ done: afterUpdate })
}

const updateVacation: InstanceType<
  typeof VacationForm
>['$props']['onSubmit'] = async ({ data, done }) => {
  try {
    await updateVacationMutation(data)
    done(true)
    await execute()
    announce(lang.value.announce.saved)
  } catch (e) {
    done(false)
  }
}

const openDeleteVacationDialog = ({ data }: { data: VacationData }) => {
  $q.dialog({
    html: true,
    cancel: true,
    message: `${lang.value.vacation.messages.verifyDeletion}<br />
    ${data.name}: ${data.startDate} - ${data.endDate}`
  }).onOk(async () => {
    try {
      await deleteVacationMutation({ id: data.id! })
      await execute()
      announce(lang.value.announce.deleted)
    } catch (e) {
      $q.notify({
        type: 'negative',
        message: lang.value.listPages.deleteFailed
      })
    }
  })
}

onMounted(async () => {
  execute()
})
</script>
