<template>
  <q-page class="q-page--flush">
    <page-header :title="customerName || lang.customer.title">
      <template #actions>
        <q-btn
          outline
          no-caps
          icon="i-mdi-edit"
          data-testid="edit-customer"
          :label="lang.account.overview.editDetails"
          :disable="!customer"
          @click="openUpdate"
        />
      </template>
      <template #breadcrumb>
        <q-breadcrumbs active-color="primary">
          <q-breadcrumbs-el :label="lang.customers" to="/admin/customers" />
          <q-breadcrumbs-el :label="customerName || '—'" />
        </q-breadcrumbs>
      </template>
    </page-header>

    <page-state
      v-if="failed"
      state="error"
      :error="errorMessage"
      @retry="refetch"
    />
    <page-state
      v-else-if="pending"
      state="loading"
      :rows="3"
      :line-height="30"
    />

    <section-band v-else :title="lang.account.overview.details">
      <div v-if="customer" class="p-3">
        <customer-card :model-value="customer" use-comments wide />
      </div>
      <div v-else class="px-3 py-6 text-[13px] text-on-surface-variant">
        {{ lang.listPages.emptyCustomers }}
      </div>
    </section-band>
  </q-page>

  <responsive-dialog
    ref="updateDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="submitUpdate"
  >
    <template #title>{{ lang.account.overview.editDetails }}</template>
    <customer-form
      ref="updateFormRef"
      use-comments
      use-rating
      @submit="updateCustomer"
    />
  </responsive-dialog>
</template>

<script lang="ts">
export default {
  name: 'AdminCustomerPage'
}
</script>

<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useQuasar } from 'quasar'
import PageHeader from '../../../components/shell/PageHeader.vue'
import SectionBand from '../../../components/shell/SectionBand.vue'
import PageState from '../../../components/States/PageState.vue'
import CustomerCard from '../../../components/customer/CustomerCard.vue'
import CustomerForm from '../../../components/customer/CustomerForm.vue'
import { ResponsiveDialog } from '@simsustech/quasar-components'
import { useLang } from '../../../lang/index.js'
import { announce } from '../../../announce.js'
import { useAdminGetCustomerQuery } from 'src/queries/admin/customer.js'
import { useAdminUpdateCustomerMutation } from 'src/mutations/admin/customer.js'

const lang = useLang()
const $q = useQuasar()
const route = useRoute()

const { customer, customerId, status, error, refetch } =
  useAdminGetCustomerQuery()
customerId.value = Number(route.params.id) || null

const failed = computed(() => status.value === 'error')
const pending = computed(() => status.value === 'pending')
const errorMessage = computed(() =>
  error.value instanceof Error ? error.value.message : undefined
)
const customerName = computed(() =>
  customer.value
    ? `${customer.value.firstName ?? ''} ${customer.value.lastName ?? ''}`.trim()
    : ''
)

const { mutateAsync: updateCustomerMutation } = useAdminUpdateCustomerMutation()

const updateDialogRef = ref<typeof ResponsiveDialog>()
const updateFormRef = ref<typeof CustomerForm>()

const openUpdate = () => {
  updateDialogRef.value?.functions.open()
  nextTick(() => {
    updateFormRef.value?.functions.setValue(customer.value)
  })
}

const submitUpdate: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = ({ done }) => {
  updateFormRef.value?.functions.submit({ done })
}

const updateCustomer: InstanceType<
  typeof CustomerForm
>['$props']['onSubmit'] = async ({ customer: record, done }) => {
  delete record.accountId

  try {
    await updateCustomerMutation(record)
    done()
    updateDialogRef.value?.functions.close()
    refetch()
    announce(lang.value.listPages.savedCustomer)
    $q.notify({ type: 'positive', message: lang.value.listPages.savedCustomer })
  } catch (e) {
    done(false)
    $q.notify({ type: 'negative', message: lang.value.serverError })
  }
}
</script>
