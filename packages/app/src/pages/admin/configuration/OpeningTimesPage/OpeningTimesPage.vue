<template>
  <!-- One frame for every configuration screen: head band, states, one ruled band, pager. -->
  <resource-screen
    :title="lang.openingTimes.title"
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
    <opening-times-list
      v-if="openingTimes?.length"
      :model-value="openingTimes"
      show-edit-button
      show-delete-button
      @update="openUpdateOpeningTimeDialog"
      @delete="openDeleteOpeningTimeDialog"
    />
    <div
      v-else
      class="px-3 py-6 text-center text-[13px] text-on-surface-variant"
    >
      {{ lang.listPages.noResults }}
    </div>
  </resource-screen>
  <responsive-dialog
    ref="createOpeningTimeDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="create"
  >
    <opening-time-form
      ref="createOpeningTimeFormRef"
      :unavailable-holidays-options="unavailableHolidaysOptions"
      @submit="createOpeningTime"
    />
  </responsive-dialog>
  <responsive-dialog
    ref="updateOpeningTimeDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="update"
  >
    <opening-time-form
      ref="updateOpeningTimeFormRef"
      :unavailable-holidays-options="unavailableHolidaysOptions"
      @submit="updateOpeningTime"
    />
  </responsive-dialog>
</template>

<script lang="ts">
export default {
  name: 'AdminOpeningTimesPage'
}
</script>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { useQuasar } from 'quasar'
import { useLang } from '../../../../lang/index.js'
import { announce } from '../../../../announce.js'
import { ResponsiveDialog } from '@simsustech/quasar-components'
import ResourceScreen from '../../../../components/shell/ResourceScreen.vue'
import type { OpeningTime } from '@petboarding/api/zod'
import OpeningTimeForm from '../../../../components/booking/OpeningTimeForm.vue'
import OpeningTimesList from '../../../../components/openingTime/OpeningTimesList.vue'
import { EventBus } from 'quasar'
import { inject } from 'vue'
import {
  useConfigurationGetHolidaysQuery,
  useConfigurationGetOpeningTimesQuery
} from '../../../../queries/configuration/openingTime.js'
import {
  useConfigurationCreateOpeningTimeMutation,
  useConfigurationDeleteOpeningTimeMutation,
  useConfigurationUpdateOpeningTimeMutation
} from '../../../../mutations/configuration/openingTime.js'

const bus = inject<EventBus>('bus')!
const openFromBus = () => openCreateDialog()
bus.on(
  'administrator-configuration-open-opening-times-create-dialog',
  openFromBus
)
// A listener that outlives its page answers a second page's FAB with this page's dialog.
onUnmounted(() =>
  bus.off(
    'administrator-configuration-open-opening-times-create-dialog',
    openFromBus
  )
)
const $q = useQuasar()

const { holidays, refetch: executeHolidays } =
  useConfigurationGetHolidaysQuery()

const {
  openingTimes,
  refetch: execute,
  isLoading,
  error,
  page,
  rowsPerPage
} = useConfigurationGetOpeningTimesQuery()
const total = computed(() => openingTimes.value?.at(0)?.total || 0)
const setPage = (value: number) => {
  page.value = value
}
const errorMessage = computed(
  () => (error.value as Error | null)?.message ?? undefined
)

const { mutateAsync: createOpeningTimeMutation } =
  useConfigurationCreateOpeningTimeMutation()
const { mutateAsync: updateOpeningTimeMutation } =
  useConfigurationUpdateOpeningTimeMutation()
const { mutateAsync: deleteOpeningTimeMutation } =
  useConfigurationDeleteOpeningTimeMutation()

const unavailableHolidaysOptions = computed(() => {
  return holidays.value?.map((v, i) => ({
    label: v.name,
    value: v.rule
  }))
})

const lang = useLang()

const createOpeningTimeDialogRef = ref<InstanceType<typeof ResponsiveDialog>>()
const createOpeningTimeFormRef = ref<InstanceType<typeof OpeningTimeForm>>()
const openCreateDialog = () => {
  createOpeningTimeDialogRef.value?.functions.open()
}

const create: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = async ({ done }) => {
  const afterCreate = (success?: boolean) => {
    done(success)
    execute()
  }
  createOpeningTimeFormRef.value?.functions.submit({ done: afterCreate })
}

const createOpeningTime: InstanceType<
  typeof OpeningTimeForm
>['$props']['onSubmit'] = async ({ data, done }) => {
  try {
    await createOpeningTimeMutation(data)
    done(true)
    await execute()
    announce(lang.value.announce.saved)
  } catch (e) {
    done(false)
  }
}

const updateOpeningTimeDialogRef = ref<typeof ResponsiveDialog>()
const updateOpeningTimeFormRef = ref<typeof OpeningTimeForm>()

const openUpdateOpeningTimeDialog = ({ data }: { data: OpeningTime }) => {
  updateOpeningTimeDialogRef.value?.functions.open()
  nextTick(() => {
    updateOpeningTimeFormRef.value?.functions.setValue(data)
  })
}

const update: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = async ({ done }) => {
  const afterUpdate = (success?: boolean) => {
    done(success)
    execute()
  }
  updateOpeningTimeFormRef.value?.functions.submit({ done: afterUpdate })
}

const updateOpeningTime: InstanceType<
  typeof OpeningTimeForm
>['$props']['onSubmit'] = async ({ data, done }) => {
  try {
    await updateOpeningTimeMutation(data)
    done(true)
    await execute()
    announce(lang.value.announce.saved)
  } catch (e) {
    done(false)
  }
}

const openDeleteOpeningTimeDialog = ({ data }: { data: OpeningTime }) => {
  $q.dialog({
    html: true,
    cancel: true,
    message: `${lang.value.openingTime.messages.verifyDeletion}<br />
    ${lang.value.openingTime.fields.startTime}: ${data.startTime}<br />
    ${lang.value.openingTime.fields.endTime}: ${data.endTime}
    `
  }).onOk(async () => {
    try {
      await deleteOpeningTimeMutation({ id: data.id })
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
  executeHolidays()
})
</script>
