<template>
  <!-- One frame for every configuration screen: head band, states, one ruled band, pager. -->
  <resource-screen
    :title="lang.kennel.title"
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
    <kennels-list
      v-if="kennels?.length"
      :model-value="kennels"
      show-edit-button
      show-delete-button
      @update="openUpdateKennelDialog"
      @delete="openDeleteKennelDialog"
    />
    <div
      v-else
      class="px-3 py-6 text-center text-[13px] text-on-surface-variant"
    >
      {{ lang.listPages.noResults }}
    </div>
  </resource-screen>
  <responsive-dialog
    ref="createKennelDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="create"
  >
    <kennel-form
      ref="createKennelFormRef"
      :buildings="buildings ?? []"
      @submit="createKennel"
    />
  </responsive-dialog>
  <responsive-dialog
    ref="updateKennelDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="update"
  >
    <kennel-form
      ref="updateKennelFormRef"
      :buildings="buildings ?? []"
      @submit="updateKennel"
    />
  </responsive-dialog>
</template>

<script lang="ts">
export default {
  name: 'AdminKennelsPage'
}
</script>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { useLang } from '../../../../lang/index.js'
import { announce } from '../../../../announce.js'
import { ResponsiveDialog } from '@simsustech/quasar-components'
import ResourceScreen from '../../../../components/shell/ResourceScreen.vue'
import type { Kennel } from '@petboarding/api/zod'
import KennelForm from '../../../../components/kennel/KennelForm.vue'
import KennelsList from '../../../../components/kennel/KennelsList.vue'
import { useQuasar } from 'quasar'

import { EventBus } from 'quasar'
import { inject } from 'vue'
import { useConfigurationGetBuildingsQuery } from 'src/queries/configuration/building.js'
import { useConfigurationGetKennelsQuery } from 'src/queries/configuration/kennel.js'
import {
  useConfigurationCreateKennelMutation,
  useConfigurationDeleteKennelMutation,
  useConfigurationUpdateKennelMutation
} from 'src/mutations/configuration/kennel.js'

const bus = inject<EventBus>('bus')!
const openFromBus = () => openCreateDialog()
bus.on('administrator-configuration-open-kennels-create-dialog', openFromBus)
// A listener that outlives its page answers a second page's FAB with this page's dialog.
onUnmounted(() =>
  bus.off('administrator-configuration-open-kennels-create-dialog', openFromBus)
)

const { buildings, refetch: executeBuildings } =
  useConfigurationGetBuildingsQuery()

const {
  kennels,
  refetch: execute,
  isLoading,
  error,
  page,
  rowsPerPage
} = useConfigurationGetKennelsQuery()
const total = computed(() => kennels.value?.at(0)?.total || 0)
const setPage = (value: number) => {
  page.value = value
}
const errorMessage = computed(
  () => (error.value as Error | null)?.message ?? undefined
)

const { mutateAsync: createKennelMutation } =
  useConfigurationCreateKennelMutation()
const { mutateAsync: updateKennelMutation } =
  useConfigurationUpdateKennelMutation()
const { mutateAsync: deleteKennelMutation } =
  useConfigurationDeleteKennelMutation()

const lang = useLang()
const $q = useQuasar()

const createKennelDialogRef = ref<InstanceType<typeof ResponsiveDialog>>()
const createKennelFormRef = ref<InstanceType<typeof KennelForm>>()
const openCreateDialog = () => {
  createKennelDialogRef.value?.functions.open()
}

const create: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = async ({ done }) => {
  const afterCreate = (success?: boolean) => {
    done(success)
    execute()
  }
  createKennelFormRef.value?.functions.submit({ done: afterCreate })
}

const createKennel: InstanceType<
  typeof KennelForm
>['$props']['onSubmit'] = async ({ data, done }) => {
  try {
    await createKennelMutation(data)
    done(true)
    await execute()
    announce(lang.value.announce.saved)
  } catch (e) {
    done(false)
  }
}

const updateKennelDialogRef = ref<typeof ResponsiveDialog>()
const updateKennelFormRef = ref<typeof KennelForm>()

const openUpdateKennelDialog = ({ data }: { data: Kennel }) => {
  updateKennelDialogRef.value?.functions.open()
  nextTick(() => {
    updateKennelFormRef.value?.functions.setValue(data)
  })
}

const update: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = async ({ done }) => {
  const afterUpdate = (success?: boolean) => {
    done(success)
    execute()
  }
  updateKennelFormRef.value?.functions.submit({ done: afterUpdate })
}

const updateKennel: InstanceType<
  typeof KennelForm
>['$props']['onSubmit'] = async ({ data, done }) => {
  try {
    await updateKennelMutation(data)
    done(true)
    await execute()
    announce(lang.value.announce.saved)
  } catch (e) {
    done(false)
  }
}

const openDeleteKennelDialog = ({ data }: { data: Kennel }) => {
  $q.dialog({
    html: true,
    cancel: true,
    message: `${lang.value.kennel.messages.verifyDeletion}<br />
    ${lang.value.kennel.fields.name}: ${data.name}<br />
    ${lang.value.kennel.fields.building}: ${data.building?.name}
    `
  }).onOk(async () => {
    try {
      await deleteKennelMutation({ id: data.id })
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
  executeBuildings()
})
</script>
