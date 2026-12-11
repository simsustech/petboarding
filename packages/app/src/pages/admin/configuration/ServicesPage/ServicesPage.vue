<template>
  <!-- One frame for every configuration screen: head band, states, one ruled band, pager. -->
  <resource-screen
    :title="lang.service.title"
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
    <services-list
      v-if="services?.length"
      :model-value="services"
      show-edit-button
      show-delete-button
      @update="openUpdateServiceDialog"
      @delete="openDeleteServiceDialog"
    />
    <div
      v-else
      class="px-3 py-6 text-center text-[13px] text-on-surface-variant"
    >
      {{ lang.listPages.noResults }}
    </div>
  </resource-screen>
  <responsive-dialog
    ref="createServiceDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="create"
  >
    <service-form ref="createServiceFormRef" @submit="createService" />
  </responsive-dialog>
  <responsive-dialog
    ref="updateServiceDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="update"
  >
    <service-form ref="updateServiceFormRef" @submit="updateService" />
  </responsive-dialog>
</template>

<script lang="ts">
export default {
  name: 'AdminServicesPage'
}
</script>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { useLang } from '../../../../lang/index.js'
import { announce } from '../../../../announce.js'
import { ResponsiveDialog } from '@simsustech/quasar-components'
import ResourceScreen from '../../../../components/shell/ResourceScreen.vue'
import type { Service } from '@petboarding/api/zod'
import { useQuasar } from 'quasar'
import ServicesList from '../../../../components/service/ServicesList.vue'
import ServiceForm from '../../../../components/service/ServiceForm.vue'
import { EventBus } from 'quasar'
import { inject } from 'vue'
import { useConfigurationGetServicesQuery } from 'src/queries/configuration/service.js'
import {
  useConfigurationCreateServiceMutation,
  useConfigurationDeleteServiceMutation,
  useConfigurationUpdateServiceMutation
} from 'src/mutations/configuration/service.js'

const bus = inject<EventBus>('bus')!
const openFromBus = () => openCreateDialog()
bus.on('administrator-configuration-open-services-create-dialog', openFromBus)
// A listener that outlives its page answers a second page's FAB with this page's dialog.
onUnmounted(() =>
  bus.off(
    'administrator-configuration-open-services-create-dialog',
    openFromBus
  )
)

const {
  services,
  refetch: execute,
  isLoading,
  error,
  page,
  rowsPerPage
} = useConfigurationGetServicesQuery()
const total = computed(() => services.value?.at(0)?.total || 0)
const setPage = (value: number) => {
  page.value = value
}
const errorMessage = computed(
  () => (error.value as Error | null)?.message ?? undefined
)

const { mutateAsync: createServiceMutation } =
  useConfigurationCreateServiceMutation()
const { mutateAsync: updateServiceMutation } =
  useConfigurationUpdateServiceMutation()
const { mutateAsync: deleteServiceMutation } =
  useConfigurationDeleteServiceMutation()

const lang = useLang()
const $q = useQuasar()

const createServiceDialogRef = ref<InstanceType<typeof ResponsiveDialog>>()
const createServiceFormRef = ref<InstanceType<typeof ServiceForm>>()
const openCreateDialog = () => {
  createServiceDialogRef.value?.functions.open()
}

const create: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = async ({ done }) => {
  const afterCreate = (success?: boolean) => {
    done(success)
    execute()
  }
  createServiceFormRef.value?.functions.submit({ done: afterCreate })
}

const createService: InstanceType<
  typeof ServiceForm
>['$props']['onSubmit'] = async ({ data, done }) => {
  try {
    await createServiceMutation(data)
    done(true)
    await execute()
    announce(lang.value.announce.saved)
  } catch (e) {
    done(false)
  }
}

const updateServiceDialogRef = ref<typeof ResponsiveDialog>()
const updateServiceFormRef = ref<typeof ServiceForm>()

const openUpdateServiceDialog = ({ data }: { data: Service }) => {
  updateServiceDialogRef.value?.functions.open()
  nextTick(() => {
    updateServiceFormRef.value?.functions.setValue(data)
  })
}

const update: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = async ({ done }) => {
  const afterUpdate = async (success?: boolean) => {
    done(success)
    await execute()
  }
  updateServiceFormRef.value?.functions.submit({ done: afterUpdate })
}

const updateService: InstanceType<
  typeof ServiceForm
>['$props']['onSubmit'] = async ({ data, done }) => {
  try {
    await updateServiceMutation(data)
    done(true)
    await execute()
    announce(lang.value.announce.saved)
  } catch (e) {
    done(false)
  }
}

const openDeleteServiceDialog = ({ data }: { data: Service }) => {
  $q.dialog({
    html: true,
    cancel: true,
    message: `${lang.value.service.messages.verifyDeletion}<br />
    ${lang.value.service.fields.name}: ${data.name}<br />
    `
  }).onOk(async () => {
    try {
      await deleteServiceMutation({ id: data.id })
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
