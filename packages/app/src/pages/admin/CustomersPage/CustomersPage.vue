<template>
  <q-page class="q-page--flush">
    <page-header :title="lang.customers">
      <template #actions>
        <q-btn
          outline
          no-caps
          icon="i-mdi-add"
          data-testid="create-customer"
          :label="lang.customer.addTitle"
          @click="createDialogRef?.functions.open()"
        />
      </template>
      <template #filters>
        <q-input
          v-model="searchPhrase"
          outlined
          dense
          hide-bottom-space
          class="w-72"
          :label="lang.search"
          data-testid="customer-search"
        >
          <template #prepend><q-icon name="i-mdi-search" /></template>
        </q-input>
      </template>
    </page-header>

    <page-state
      v-if="failed"
      state="error"
      :error="errorMessage"
      @retry="retry"
    />

    <section-band :title="lang.customers" :count="customers?.length ?? 0">
      <ul
        v-if="customers?.length"
        class="divide-y divide-[var(--q-outline-variant)]"
      >
        <li v-for="entry in customers" :key="entry.id">
          <router-link
            class="flex flex-wrap items-baseline gap-x-3 gap-y-1 px-3 py-[0.55rem] hover:bg-[var(--q-surface-container-low)]"
            :to="`/admin/customers/${entry.id}`"
            :data-testid="`customer-row-${entry.id}`"
          >
            <span class="text-[13px] font-medium">
              {{ entry.firstName }} {{ entry.lastName }}
            </span>
            <span class="font-mono text-[12px]">{{
              entry.telephoneNumber
            }}</span>
            <span class="text-[12px] text-[var(--q-on-surface-variant)]">
              {{ entry.postalCode }} {{ entry.city }}
            </span>
          </router-link>
        </li>
      </ul>
      <div v-else class="px-3 py-6 text-[13px] text-on-surface-variant">
        {{ lang.listPages.emptyCustomers }}
      </div>
    </section-band>
  </q-page>

  <responsive-dialog
    ref="createDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="submitCreate"
  >
    <template #title>{{ lang.customer.addTitle }}</template>
    <customer-form
      ref="createFormRef"
      use-comments
      use-rating
      @submit="createCustomer"
    />
  </responsive-dialog>
</template>

<script lang="ts">
export default {
  name: 'AdminCustomersPage'
}
</script>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useQuasar } from 'quasar'
import PageHeader from '../../../components/shell/PageHeader.vue'
import SectionBand from '../../../components/shell/SectionBand.vue'
import PageState from '../../../components/States/PageState.vue'
import CustomerForm from '../../../components/customer/CustomerForm.vue'
import { ResponsiveDialog } from '@simsustech/quasar-components'
import { useLang } from '../../../lang/index.js'
import { announce } from '../../../announce.js'
import { useAdminSearchCustomersQuery } from 'src/queries/admin/customer.js'
import { useAdminCreateCustomerMutation } from 'src/mutations/admin/customer.js'

const lang = useLang()
const $q = useQuasar()
const router = useRouter()

const { customers, searchPhrase, status, error, refetch } =
  useAdminSearchCustomersQuery()

const failed = computed(() => status.value === 'error')
const errorMessage = computed(() =>
  error.value instanceof Error ? error.value.message : undefined
)
const retry = () => refetch()

const { mutateAsync: createCustomerMutation } = useAdminCreateCustomerMutation()

const createDialogRef = ref<typeof ResponsiveDialog>()
const createFormRef = ref<typeof CustomerForm>()

const submitCreate: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = ({ done }) => {
  createFormRef.value?.functions.submit({ done })
}

const createCustomer: InstanceType<
  typeof CustomerForm
>['$props']['onSubmit'] = async ({ customer, done }) => {
  delete customer.accountId

  try {
    const created = await createCustomerMutation(customer)
    done()
    createDialogRef.value?.functions.close()
    announce(lang.value.listPages.savedCustomer)
    $q.notify({ type: 'positive', message: lang.value.listPages.savedCustomer })
    if (created?.id) router.push(`/admin/customers/${created.id}`)
  } catch (e) {
    done(false)
    $q.notify({ type: 'negative', message: lang.value.serverError })
  }
}
</script>
