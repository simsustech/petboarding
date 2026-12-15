<template>
  <!-- One record, so one band: the customer's own details. The band is the frame the card sits in,
       not the card's own furniture — the card is another wave's subject. -->
  <q-page class="q-page--flush">
    <page-header :title="lang.customer.title">
      <template #actions>
        <q-btn
          outline
          no-caps
          icon="i-mdi-add"
          data-testid="create-customer-details"
          :label="
            customerData
              ? lang.account.overview.editDetails
              : lang.account.overview.addDetails
          "
          @click="customerData ? openUpdateDialog() : openCreateDialog()"
        />
        <q-btn
          v-if="customerData"
          flat
          no-caps
          icon="i-mdi-delete-outline"
          data-testid="delete-customer-details"
          :label="lang.listPages.deleteCustomerDetails"
          :loading="removing"
          @click="confirmDelete"
        />
      </template>
    </page-header>

    <!-- A failed request is a page-level fact: an empty band would read as "you have no details". -->
    <page-state
      v-if="failed"
      state="error"
      :error="errorMessage"
      @retry="executeCustomer"
    />
    <page-state
      v-else-if="pending"
      state="loading"
      :rows="3"
      :line-height="30"
    />

    <section-band v-else :title="lang.account.overview.details">
      <div v-if="customerData" class="p-3">
        <customer-card class="max-w-[520px]" :model-value="customerData" />
      </div>
      <!-- An account without a customer profile is a valid state; the page says what to do instead of
           rendering empty (the create dialog opens from the floating action in the fabs slot). -->
      <div
        v-else
        class="px-3 py-6 text-center text-[13px] text-on-surface-variant"
      >
        {{ lang.contactPerson.messages.addCustomerDetails }}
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
    <customer-form
      ref="updateCustomerFormRef"
      @submit="updateCustomer"
    ></customer-form>
  </responsive-dialog>
  <responsive-dialog
    ref="createDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="create"
  >
    <customer-form
      ref="createCustomerFormRef"
      @submit="createCustomer"
    ></customer-form>
  </responsive-dialog>
</template>

<script lang="ts">
export default {
  name: 'AccountCustomerPage'
}
</script>

<script setup lang="ts">
import { ref, nextTick, onMounted, computed } from 'vue'
import { ResourcePage, ResponsiveDialog } from '@simsustech/quasar-components'
import CustomerForm from '../../../components/customer/CustomerForm.vue'
import CustomerCard from '../../../components/customer/CustomerCard.vue'
import PageHeader from '../../../components/shell/PageHeader.vue'
import SectionBand from '../../../components/shell/SectionBand.vue'
import PageState from '../../../components/States/PageState.vue'
import { inject } from 'vue'
import { EventBus } from 'quasar'
import { useQuasar } from 'quasar'
import { useLang } from '../../../lang/index.js'
import { announce } from '../../../announce.js'
import { useAccountGetCustomerQuery } from '../../../queries/account/customer.js'
import {
  useAccountCreateCustomerMutation,
  useAccountDeleteCustomerMutation,
  useAccountUpdateCustomerMutation
} from '../../../mutations/account/customer'

const bus = inject<EventBus>('bus')!
const lang = useLang()
const $q = useQuasar()
const {
  customer: customerData,
  refetch: executeCustomer,
  status,
  error
} = useAccountGetCustomerQuery()

// The composable hands back the query's own state, so a failure is readable here rather than silent.
const failed = computed(() => status.value === 'error')
const pending = computed(() => status.value === 'pending')
const errorMessage = computed(() =>
  error.value instanceof Error ? error.value.message : undefined
)

const { mutateAsync: createCustomerMutation } =
  useAccountCreateCustomerMutation()
const { mutateAsync: updateCustomerMutation } =
  useAccountUpdateCustomerMutation()
const { mutateAsync: removeCustomer, isLoading: removing } =
  useAccountDeleteCustomerMutation()

/**
 * Removing the details is asked first, in one sentence that says what it means, and the API's
 * refusal — pets or bookings still pointing at the record — is shown as the sentence it is.
 */
const confirmDelete = () => {
  $q.dialog({
    title: lang.value.listPages.deleteCustomerDetails,
    message: lang.value.listPages.deleteCustomerDetailsConfirm,
    cancel: true,
    persistent: false
  }).onOk(async () => {
    try {
      await removeCustomer()
      announce(lang.value.listPages.customerDetailsDeleted)
      await executeCustomer()
    } catch (error) {
      announce(
        error instanceof Error ? error.message : String(error),
        'negative'
      )
    }
  })
}

const updateCustomerFormRef = ref<typeof CustomerForm>()
const createCustomerFormRef = ref<typeof CustomerForm>()
const updateDialogRef = ref<typeof ResponsiveDialog>()
const createDialogRef = ref<typeof ResponsiveDialog>()
// const updateDialogOpened = ref(false)
const openUpdateDialog: InstanceType<
  typeof ResourcePage
>['$props']['onUpdate'] = ({ data } = {}) => {
  // The card's own edit button passes the record; the header action calls this without an
  // argument, so the handler has to fall back to what the page already loaded.
  const record = data ?? customerData.value
  updateDialogRef.value?.functions.open()
  nextTick(() => {
    updateCustomerFormRef.value?.functions.setValue(record)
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
    executeCustomer()
  }
  updateCustomerFormRef.value?.functions.submit({ done: afterUpdate })
}

const create: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = async ({ done }) => {
  const afterCreate = (success?: boolean) => {
    done(success)
    executeCustomer()
  }
  createCustomerFormRef.value?.functions.submit({ done: afterCreate })
}

const updateCustomer: InstanceType<
  typeof CustomerForm
>['$props']['onSubmit'] = async ({ customer, done }) => {
  delete customer.accountId
  delete customer.rating
  delete customer.comments

  try {
    await updateCustomerMutation(customer)

    done()
    await executeCustomer()
    announce(lang.value.listPages.savedCustomer)
    $q.notify({
      type: 'positive',
      message: lang.value.listPages.savedCustomer
    })
  } catch (e) {
    $q.notify({
      type: 'negative',
      message: lang.value.listPages.saveFailed
    })
  }
}

const createCustomer: InstanceType<
  typeof CustomerForm
>['$props']['onSubmit'] = async ({ customer, done }) => {
  delete customer.accountId
  delete customer.rating
  delete customer.comments

  try {
    await createCustomerMutation(customer)

    done()
    await executeCustomer()
    announce(lang.value.listPages.savedCustomer)
    $q.notify({
      type: 'positive',
      message: lang.value.listPages.savedCustomer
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
})
</script>
