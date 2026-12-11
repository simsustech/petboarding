<template>
  <!-- One frame for every configuration screen: head band, states, one ruled band, pager. -->
  <resource-screen
    :title="lang.announcement.title"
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
    <announcements-list
      v-if="announcements?.length"
      :model-value="announcements"
      show-edit-button
      show-delete-button
      @update="openUpdateAnnouncementDialog"
      @delete="openDeleteAnnouncementDialog"
    />
    <div
      v-else
      class="px-3 py-6 text-center text-[13px] text-on-surface-variant"
    >
      {{ lang.listPages.noResults }}
    </div>
  </resource-screen>
  <responsive-dialog
    ref="createAnnouncementDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="create"
  >
    <announcement-form
      ref="createAnnouncementFormRef"
      @submit="createAnnouncement"
    />
  </responsive-dialog>
  <responsive-dialog
    ref="updateAnnouncementDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="update"
  >
    <announcement-form
      ref="updateAnnouncementFormRef"
      @submit="updateAnnouncement"
    />
  </responsive-dialog>
</template>

<script lang="ts">
export default {
  name: 'AdminAnnouncementsPage'
}
</script>

<script setup lang="ts">
import { computed, inject, nextTick, onMounted, onUnmounted, ref } from 'vue'
import { useLang } from '../../../lang/index.js'
import { announce } from '../../../announce.js'
import { ResponsiveDialog } from '@simsustech/quasar-components'
import ResourceScreen from '../../../components/shell/ResourceScreen.vue'
import type { Announcement } from '@petboarding/api/zod'
import AnnouncementForm from '../../../components/announcement/AnnouncementForm.vue'
import AnnouncementsList from '../../../components/announcement/AnnouncementsList.vue'
import { useQuasar } from 'quasar'
import { EventBus } from 'quasar'
import { useConfigurationGetAnnouncementsQuery } from 'src/queries/configuration/announcement.js'
import {
  useConfigurationCreateAnnouncementMutation,
  useConfigurationDeleteAnnouncementMutation,
  useConfigurationUpdateAnnouncementMutation
} from 'src/mutations/configuration/announcement.js'

const bus = inject<EventBus>('bus')!
const openFromBus = () => openCreateDialog()
bus.on(
  'administrator-configuration-open-announcements-create-dialog',
  openFromBus
)
// A listener that outlives its page answers a second page's FAB with this page's dialog.
onUnmounted(() =>
  bus.off(
    'administrator-configuration-open-announcements-create-dialog',
    openFromBus
  )
)

const {
  announcements,
  refetch: execute,
  isLoading,
  error,
  page,
  rowsPerPage
} = useConfigurationGetAnnouncementsQuery()
const total = computed(() => announcements.value?.at(0)?.total || 0)
const setPage = (value: number) => {
  page.value = value
}
const errorMessage = computed(
  () => (error.value as Error | null)?.message ?? undefined
)

const { mutateAsync: createAnnouncementMutation } =
  useConfigurationCreateAnnouncementMutation()
const { mutateAsync: updateAnnouncementMutation } =
  useConfigurationUpdateAnnouncementMutation()
const { mutateAsync: deleteAnnouncementMutation } =
  useConfigurationDeleteAnnouncementMutation()

const lang = useLang()
const $q = useQuasar()

const createAnnouncementDialogRef = ref<InstanceType<typeof ResponsiveDialog>>()
const createAnnouncementFormRef = ref<InstanceType<typeof AnnouncementForm>>()
const openCreateDialog = () => {
  createAnnouncementDialogRef.value?.functions.open()
}

const create: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = async ({ done }) => {
  const afterCreate = (success?: boolean) => {
    done(success)
    execute()
  }
  createAnnouncementFormRef.value?.functions.submit({ done: afterCreate })
}

const createAnnouncement: InstanceType<
  typeof AnnouncementForm
>['$props']['onSubmit'] = async ({ data, done }) => {
  try {
    await createAnnouncementMutation(data)
    done(true)
    await execute()
    announce(lang.value.announce.saved)
  } catch (e) {
    done(false)
  }
}

const updateAnnouncementDialogRef = ref<typeof ResponsiveDialog>()
const updateAnnouncementFormRef = ref<typeof AnnouncementForm>()

const openUpdateAnnouncementDialog = ({ data }: { data: Announcement }) => {
  updateAnnouncementDialogRef.value?.functions.open()
  nextTick(() => {
    updateAnnouncementFormRef.value?.functions.setValue(data)
  })
}

const update: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = async ({ done }) => {
  const afterUpdate = (success?: boolean) => {
    done(success)
    execute()
  }
  updateAnnouncementFormRef.value?.functions.submit({ done: afterUpdate })
}

const updateAnnouncement: InstanceType<
  typeof AnnouncementForm
>['$props']['onSubmit'] = async ({ data, done }) => {
  try {
    await updateAnnouncementMutation(data)
    done(true)
    await execute()
    announce(lang.value.announce.saved)
  } catch (e) {
    done(false)
  }
}

const openDeleteAnnouncementDialog = ({ data }: { data: Announcement }) => {
  $q.dialog({
    html: true,
    cancel: true,
    message: `${lang.value.announcement.messages.verifyDeletion}<br />
    ${lang.value.announcement.fields.title}: ${data.title}<br />
    ${lang.value.announcement.fields.message}: ${data.message}
    `
  }).onOk(async () => {
    try {
      await deleteAnnouncementMutation({ id: data.id })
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
