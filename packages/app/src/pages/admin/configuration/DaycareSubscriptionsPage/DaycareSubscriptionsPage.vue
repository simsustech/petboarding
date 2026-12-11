<template>
  <!-- One frame for every configuration screen: head band, states, one ruled band, pager. The
       informational banner sits above the list, inside the band. -->
  <resource-screen
    :title="lang.daycareSubscription.title"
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
    <q-banner>
      <template #avatar>
        <q-icon name="i-mdi-info" color="info" />
      </template>
      {{ lang.daycareSubscription.messages.addDaycareSubscriptionNotification }}
    </q-banner>
    <daycareSubscriptions-list
      v-if="daycareSubscriptions?.length"
      :model-value="daycareSubscriptions"
      show-edit-button
      show-delete-button
      @update="openUpdateDaycareSubscriptionDialog"
      @delete="openDeleteDaycareSubscriptionDialog"
    />
    <div
      v-else
      class="px-3 py-6 text-center text-[13px] text-on-surface-variant"
    >
      {{ lang.listPages.noResults }}
    </div>
  </resource-screen>
  <responsive-dialog
    ref="createDaycareSubscriptionDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="create"
  >
    <daycareSubscription-form
      ref="createDaycareSubscriptionFormRef"
      @submit="createDaycareSubscription"
    />
  </responsive-dialog>
  <responsive-dialog
    ref="updateDaycareSubscriptionDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="update"
  >
    <daycareSubscription-form
      ref="updateDaycareSubscriptionFormRef"
      @submit="updateDaycareSubscription"
    />
  </responsive-dialog>
</template>

<script lang="ts">
export default {
  name: 'AdminDaycareSubscriptionsPage'
}
</script>

<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { useLang } from '../../../../lang/index.js'
import { announce } from '../../../../announce.js'
import { ResponsiveDialog } from '@simsustech/quasar-components'
import ResourceScreen from '../../../../components/shell/ResourceScreen.vue'
import type { DaycareSubscription } from '@petboarding/api/zod'
import DaycareSubscriptionForm from '../../../../components/daycareSubscription/DaycareSubscriptionForm.vue'
import DaycareSubscriptionsList from '../../../../components/daycareSubscription/DaycareSubscriptionsList.vue'
import { useQuasar } from 'quasar'
import { EventBus } from 'quasar'
import { inject } from 'vue'
import {
  useConfigurationCreateDaycareSubscriptionMutation,
  useConfigurationDeleteDaycareSubscriptionMutation,
  useConfigurationUpdateDaycareSubscriptionMutation
} from 'src/mutations/configuration/daycareSubscription.js'
import { useConfigurationGetDaycareSubscriptionsQuery } from 'src/queries/configuration/daycareSubscription.js'

const bus = inject<EventBus>('bus')!
const openFromBus = () => openCreateDialog()
bus.on(
  'administrator-configuration-open-daycare-subscriptions-create-dialog',
  openFromBus
)
// A listener that outlives its page answers a second page's FAB with this page's dialog.
onUnmounted(() =>
  bus.off(
    'administrator-configuration-open-daycare-subscriptions-create-dialog',
    openFromBus
  )
)

const {
  daycareSubscriptions,
  refetch: execute,
  isLoading,
  error,
  page,
  rowsPerPage
} = useConfigurationGetDaycareSubscriptionsQuery()
const total = computed(() => daycareSubscriptions.value?.at(0)?.total || 0)
const setPage = (value: number) => {
  page.value = value
}
const errorMessage = computed(
  () => (error.value as Error | null)?.message ?? undefined
)

const { mutateAsync: createDaycareSubscriptionMutation } =
  useConfigurationCreateDaycareSubscriptionMutation()
const { mutateAsync: updateDaycareSubscriptionMutation } =
  useConfigurationUpdateDaycareSubscriptionMutation()
const { mutateAsync: deleteDaycareSubscriptionMutation } =
  useConfigurationDeleteDaycareSubscriptionMutation()

const lang = useLang()
const $q = useQuasar()

const createDaycareSubscriptionDialogRef =
  ref<InstanceType<typeof ResponsiveDialog>>()
const createDaycareSubscriptionFormRef =
  ref<InstanceType<typeof DaycareSubscriptionForm>>()
const openCreateDialog = () => {
  createDaycareSubscriptionDialogRef.value?.functions.open()
}

const create: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = async ({ done }) => {
  const afterCreate = (success?: boolean) => {
    done(success)
    execute()
  }
  createDaycareSubscriptionFormRef.value?.functions.submit({
    done: afterCreate
  })
}

const createDaycareSubscription: InstanceType<
  typeof DaycareSubscriptionForm
>['$props']['onSubmit'] = async ({ data, done }) => {
  try {
    await createDaycareSubscriptionMutation(data)
    done(true)
    await execute()
    announce(lang.value.announce.saved)
  } catch (e) {
    done(false)
  }
}

const updateDaycareSubscriptionDialogRef = ref<typeof ResponsiveDialog>()
const updateDaycareSubscriptionFormRef = ref<typeof DaycareSubscriptionForm>()

const openUpdateDaycareSubscriptionDialog = ({
  data
}: {
  data: DaycareSubscription
}) => {
  updateDaycareSubscriptionDialogRef.value?.functions.open()
  nextTick(() => {
    updateDaycareSubscriptionFormRef.value?.functions.setValue(data)
  })
}

const update: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = async ({ done }) => {
  const afterUpdate = (success?: boolean) => {
    done(success)
    execute()
  }
  updateDaycareSubscriptionFormRef.value?.functions.submit({
    done: afterUpdate
  })
}

const updateDaycareSubscription: InstanceType<
  typeof DaycareSubscriptionForm
>['$props']['onSubmit'] = async ({ data, done }) => {
  try {
    await updateDaycareSubscriptionMutation(data)
    done(true)
    await execute()
    announce(lang.value.announce.saved)
  } catch (e) {
    done(false)
  }
}

const openDeleteDaycareSubscriptionDialog = ({
  data
}: {
  data: DaycareSubscription
}) => {
  $q.dialog({
    html: true,
    cancel: true,
    message: `${lang.value.daycareSubscription.messages.verifyDeletion}<br />
    ${lang.value.daycareSubscription.fields.description}: ${data.description}<br />
    `
  }).onOk(async () => {
    try {
      await deleteDaycareSubscriptionMutation({ id: data.id })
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
