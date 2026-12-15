<template>
  <!-- The people the shop may reach besides the customer: they are a list, so they get a band that
       counts them, and the band says when there are none. -->
  <q-page class="q-page--flush">
    <page-header :title="lang.contactPerson.title">
      <template #actions>
        <q-btn
          outline
          no-caps
          icon="i-mdi-add"
          data-testid="create-contact-person"
          :disable="!customerData"
          :label="
            customerData
              ? lang.contactPerson.addTitle
              : lang.listPages.prerequisiteCustomer
          "
          :aria-label="
            customerData
              ? lang.contactPerson.addTitle
              : lang.listPages.prerequisiteCustomer
          "
          @click="openCreateDialog()"
        >
          <q-tooltip v-if="!customerData">
            {{ lang.contactPerson.messages.addCustomerDetails }}
          </q-tooltip>
        </q-btn>
      </template>
    </page-header>

    <!-- A failed request is a page-level fact: an empty band would read as "you have no contact people". -->
    <page-state
      v-if="failed"
      state="error"
      :error="errorMessage"
      @retry="retry"
    />
    <page-state
      v-else-if="pending"
      state="loading"
      :rows="3"
      :line-height="30"
    />

    <!-- No customer profile yet: the contact people band has nothing to belong to, so it says where
         the prerequisite is instead of counting zero. -->
    <section-band v-else-if="!customerData" :title="lang.contactPerson.title">
      <div class="px-3 py-6 text-center text-[13px] text-on-surface-variant">
        <router-link class="q-link" to="/account/customer">{{
          lang.contactPerson.messages.addCustomerDetails
        }}</router-link>
      </div>
    </section-band>

    <section-band
      v-else
      :title="lang.account.overview.contactPeople"
      :count="data?.length ?? 0"
    >
      <div
        v-if="data?.length"
        class="grid grid-cols-1 gap-3 p-3 lg:grid-cols-2 xl:grid-cols-3"
      >
        <contact-person-card
          v-for="contactPerson in data"
          :key="contactPerson.id"
          :model-value="contactPerson"
          :on-delete="deleteContactPerson"
          @update="openUpdateDialog"
        />
      </div>
      <div
        v-else
        class="px-3 py-6 text-center text-[13px] text-on-surface-variant"
      >
        {{ lang.listPages.emptyContactPeople }}
      </div>
    </section-band>
  </q-page>

  <responsive-dialog
    ref="updateDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="update"
  >
    <contact-person-form
      ref="updateContactPersonFormRef"
      @submit="updateContactPerson"
    ></contact-person-form>
  </responsive-dialog>
  <responsive-dialog
    ref="createDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="create"
  >
    <contact-person-form
      ref="createContactPersonFormRef"
      @submit="createContactPerson"
    ></contact-person-form>
  </responsive-dialog>
</template>

<script lang="ts">
export default {
  name: 'AccountContactPeoplePage'
}
</script>

<script setup lang="ts">
import { ref, nextTick, onMounted, computed } from 'vue'
import { ResourcePage, ResponsiveDialog } from '@simsustech/quasar-components'
import ContactPersonForm from '../../../components/contactperson/ContactPersonForm.vue'
import ContactPersonCard from '../../../components/contactperson/ContactPersonCard.vue'
import PageHeader from '../../../components/shell/PageHeader.vue'
import SectionBand from '../../../components/shell/SectionBand.vue'
import PageState from '../../../components/States/PageState.vue'
import { useLang } from '../../../lang/index.js'
import { announce } from '../../../announce.js'
import { extend } from 'quasar'
import { useQuasar } from 'quasar'
import { useAccountGetCustomerQuery } from 'src/queries/account/customer.js'
import { useAccountGetContactPeopleQuery } from 'src/queries/account/contactperson.js'
import {
  useAccountCreateContactPersonMutation,
  useAccountDeleteContactPersonMutation,
  useAccountUpdateContactPersonMutation
} from 'src/mutations/account/contactperson.js'

const lang = useLang()
const $q = useQuasar()

const {
  customer: customerData,
  refetch: executeCustomer,
  status: customerStatus,
  error: customerError
} = useAccountGetCustomerQuery()
const {
  contactPeople: data,
  refetch: execute,
  status: contactPeopleStatus,
  error: contactPeopleError
} = useAccountGetContactPeopleQuery()
const { mutateAsync: createContactPersonMutation } =
  useAccountCreateContactPersonMutation()
const { mutateAsync: updateContactPersonMutation } =
  useAccountUpdateContactPersonMutation()
const { mutateAsync: removeContactPerson } =
  useAccountDeleteContactPersonMutation()

/**
 * A delete is a decision, so it is asked in the deployment's words and names the person — not a
 * stray tap on a card. The band refetches after the answer and states the outcome.
 */
const deleteContactPerson: InstanceType<
  typeof ContactPersonCard
>['$props']['onDelete'] = ({ data, done }) => {
  $q.dialog({
    title: lang.value.listPages.deleteContactPerson,
    message: lang.value.listPages.deleteContactPersonConfirm(
      `${data.firstName} ${data.lastName}`
    ),
    cancel: true,
    persistent: false
  }).onOk(async () => {
    try {
      await removeContactPerson(Number(data.id))
      announce(lang.value.listPages.contactPersonDeleted)
      await execute()
      done(true)
    } catch (error) {
      announce(
        error instanceof Error ? error.message : String(error),
        'negative'
      )
      done(false)
    }
  })
}

/**
 * Two requests own this page — the customer profile decides whether the band can list anything,
 * the list decides what it lists — so either failing is a page-level fact and the retry runs both.
 */
const failedEntry = computed(() =>
  [
    { status: customerStatus.value, error: customerError.value },
    { status: contactPeopleStatus.value, error: contactPeopleError.value }
  ].find((entry) => entry.status === 'error')
)
const failed = computed(() => Boolean(failedEntry.value))
const pending = computed(
  () =>
    customerStatus.value === 'pending' ||
    contactPeopleStatus.value === 'pending'
)
const errorMessage = computed(() => {
  const error = failedEntry.value?.error
  return error instanceof Error ? error.message : undefined
})

const retry = async () => {
  await executeCustomer()
  await execute()
}

// const modelValue = ref({
//   firstName: '',
//   lastName: '',
//   telephoneNumber: ''
// })
const updateContactPersonFormRef = ref<typeof ContactPersonForm>()
const createContactPersonFormRef = ref<typeof ContactPersonForm>()
const updateDialogRef = ref<typeof ResponsiveDialog>()
const createDialogRef = ref<typeof ResponsiveDialog>()
const openUpdateDialog: InstanceType<
  typeof ResourcePage
>['$props']['onUpdate'] = ({ data }) => {
  updateDialogRef.value?.functions.open()
  nextTick(() => {
    updateContactPersonFormRef.value?.functions.setValue(data)
  })
}

const openCreateDialog: InstanceType<
  typeof ResourcePage
>['$props']['onCreate'] = () => {
  createDialogRef.value?.functions.open()
}

const update: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = async ({ done }) => {
  const afterUpdate = (success?: boolean) => {
    done(success)
    execute()
  }
  updateContactPersonFormRef.value?.functions.submit({ done: afterUpdate })
}

const create: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = async ({ done }) => {
  const afterCreate = (success?: boolean) => {
    done(success)
    execute()
  }
  createContactPersonFormRef.value?.functions.submit({ done: afterCreate })
}

const updateContactPerson: InstanceType<
  typeof ContactPersonForm
>['$props']['onSubmit'] = async ({ contactPerson, done }) => {
  contactPerson = extend(true, {}, contactPerson)
  delete contactPerson.customerId

  try {
    await updateContactPersonMutation(contactPerson)

    done()
    await execute()
    announce(lang.value.listPages.savedContactPerson)
    $q.notify({
      type: 'positive',
      message: lang.value.listPages.savedContactPerson
    })
  } catch (e) {
    $q.notify({
      type: 'negative',
      message: lang.value.listPages.saveFailed
    })
  }
}

const createContactPerson: InstanceType<
  typeof ContactPersonForm
>['$props']['onSubmit'] = async ({ contactPerson, done }) => {
  delete contactPerson.customerId

  try {
    await createContactPersonMutation(contactPerson)

    done()
    await execute()
    announce(lang.value.listPages.savedContactPerson)
    $q.notify({
      type: 'positive',
      message: lang.value.listPages.savedContactPerson
    })
  } catch (e) {
    $q.notify({
      type: 'negative',
      message: lang.value.listPages.saveFailed
    })
  }
}

onMounted(async () => {
  await executeCustomer()
  await execute()
})
</script>
