<template>
  <!-- One frame for every configuration screen: head band, states, one ruled band, pager. -->
  <resource-screen
    :title="lang.period.title"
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
    <periods-list
      v-if="periods?.length"
      :model-value="periods"
      show-edit-button
      show-delete-button
      @update="openUpdatePeriodDialog"
      @delete="openDeletePeriodDialog"
    />
    <div
      v-else
      class="px-3 py-6 text-center text-[13px] text-on-surface-variant"
    >
      {{ lang.listPages.noResults }}
    </div>
  </resource-screen>
  <responsive-dialog
    ref="createPeriodDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="create"
  >
    <period-form ref="createPeriodFormRef" @submit="createPeriod" />
  </responsive-dialog>
  <responsive-dialog
    ref="updatePeriodDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="update"
  >
    <period-form ref="updatePeriodFormRef" @submit="updatePeriod" />
  </responsive-dialog>
</template>

<script lang="ts">
export default {
  name: 'AdminPeriodsPage'
}
</script>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { useLang } from '../../../lang/index.js'
import { announce } from '../../../announce.js'
import { ResponsiveDialog } from '@simsustech/quasar-components'
import ResourceScreen from '../../../components/shell/ResourceScreen.vue'
import type { Period } from '@petboarding/api/zod'
import PeriodForm from '../../../components/period/PeriodForm.vue'
import PeriodsList from '../../../components/period/PeriodsList.vue'
import { useQuasar } from 'quasar'

import { EventBus } from 'quasar'
import { inject } from 'vue'
import { useConfigurationGetPeriodsQuery } from 'src/queries/configuration/period.js'
import {
  useConfigurationCreatePeriodMutation,
  useConfigurationDeletePeriodMutation,
  useConfigurationUpdatePeriodMutation
} from 'src/mutations/configuration/period.js'

const bus = inject<EventBus>('bus')!
const openFromBus = () => openCreateDialog()
bus.on('administrator-configuration-open-periods-create-dialog', openFromBus)
// A listener that outlives its page answers a second page's FAB with this page's dialog.
onUnmounted(() =>
  bus.off('administrator-configuration-open-periods-create-dialog', openFromBus)
)

const {
  periods,
  refetch: execute,
  isLoading,
  error,
  page,
  rowsPerPage
} = useConfigurationGetPeriodsQuery()
const total = computed(() => periods.value?.at(0)?.total || 0)
const setPage = (value: number) => {
  page.value = value
}
const errorMessage = computed(
  () => (error.value as Error | null)?.message ?? undefined
)
const { mutateAsync: createPeriodMutation } =
  useConfigurationCreatePeriodMutation()
const { mutateAsync: updatePeriodMutation } =
  useConfigurationUpdatePeriodMutation()
const { mutateAsync: deletePeriodMutation } =
  useConfigurationDeletePeriodMutation()

const lang = useLang()
const $q = useQuasar()
const createPeriodDialogRef = ref<InstanceType<typeof ResponsiveDialog>>()
const createPeriodFormRef = ref<InstanceType<typeof PeriodForm>>()
const openCreateDialog = () => {
  createPeriodDialogRef.value?.functions.open()
}

const create: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = async ({ done }) => {
  const afterCreate = (success?: boolean) => {
    done(success)
    execute()
  }
  createPeriodFormRef.value?.functions.submit({ done: afterCreate })
}

const createPeriod: InstanceType<
  typeof PeriodForm
>['$props']['onSubmit'] = async ({ data, done }) => {
  try {
    await createPeriodMutation(data)
    done(true)
    await execute()
    announce(lang.value.announce.saved)
  } catch (e) {
    done(false)
  }
}

const updatePeriodDialogRef = ref<typeof ResponsiveDialog>()
const updatePeriodFormRef = ref<typeof PeriodForm>()

const openUpdatePeriodDialog = ({ data }: { data: Period }) => {
  updatePeriodDialogRef.value?.functions.open()
  nextTick(() => {
    updatePeriodFormRef.value?.functions.setValue(data)
  })
}

const update: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = async ({ done }) => {
  const afterUpdate = (success?: boolean) => {
    done(success)
    execute()
  }
  updatePeriodFormRef.value?.functions.submit({ done: afterUpdate })
}

const updatePeriod: InstanceType<
  typeof PeriodForm
>['$props']['onSubmit'] = async ({ data, done }) => {
  try {
    await updatePeriodMutation(data)
    done(true)
    await execute()
    announce(lang.value.announce.saved)
  } catch (e) {
    done(false)
  }
}

const openDeletePeriodDialog = ({ data }: { data: Period }) => {
  $q.dialog({
    html: true,
    cancel: true,
    message: `${lang.value.period.messages.verifyDeletion}<br />
    ${lang.value.period.fields.startDate}: ${data.startDate}<br />
    ${lang.value.period.fields.endDate}: ${data.endDate}
    `
  }).onOk(async () => {
    try {
      await deletePeriodMutation({ id: data.id })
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
