<template>
  <!-- The account list: one head band, then one band that owns the table. It was a bare table on
       the page's own padding, so a failed request and an empty account list looked the same. -->
  <q-page class="q-page--flush">
    <page-header :title="lang.accounts.title" :context="lang.administrator" />

    <page-state
      v-if="failed"
      state="error"
      :error="errorMessage"
      @retry="executeAccounts"
    />
    <page-state v-else-if="isLoading" state="loading" :rows="5" />

    <section-band
      v-else
      :title="lang.accounts.title"
      :count="count ?? undefined"
    >
      <accounts-table
        v-model:pagination="pagination"
        v-model:criteria="criteria"
        :model-value="accounts"
        :mapped-roles="mappedRoles"
        :count="count"
        :icons="{
          search: 'i-mdi-search',
          cancel: 'i-mdi-cancel',
          moreVert: 'i-mdi-more-vert'
        }"
        @add-role="onAddRole"
        @remove-role="onRemoveRole"
      />
    </section-band>
  </q-page>
</template>

<script lang="ts">
export default {
  name: 'AdminAccountsPage'
}
</script>

<script setup lang="ts">
import { AccountsTable } from '@simsustech/quasar-components/authentication'
import { computed, onMounted } from 'vue'
import PageHeader from '../../components/shell/PageHeader.vue'
import SectionBand from '../../components/shell/SectionBand.vue'
import PageState from '../../components/States/PageState.vue'
import { useLang } from '../../lang/index.js'
import { PETBOARDING_ACCOUNT_ROLES } from '@petboarding/tools/constants'
import { useAdminGetAccountsQuery } from 'src/queries/admin/account.js'
import {
  useAdminAccountAddRoleMutation,
  useAdminAccountRemoveAddRoleMutation
} from 'src/mutations/admin/account.js'

const lang = useLang()

const {
  accounts,
  count,
  isLoading,
  error,
  refetch: executeAccounts,
  criteria,
  pagination
} = useAdminGetAccountsQuery()

// The query keeps its last data on a failure, so `accounts` alone cannot say whether the list
// is stale or current — the error is the fact the page shows.
const failed = computed(() => error.value !== null)
const errorMessage = computed(
  () => (error.value as Error | null)?.message ?? undefined
)
const { mutateAsync: accountAddRoleMutation } = useAdminAccountAddRoleMutation()
const { mutateAsync: accountRemoveRoleMutation } =
  useAdminAccountRemoveAddRoleMutation()

const mappedRoles = computed(() =>
  Object.values(PETBOARDING_ACCOUNT_ROLES).reduce(
    (acc, cur) => {
      acc[cur] = lang.value.account.roles[cur]
      return acc
    },
    {} as Record<PETBOARDING_ACCOUNT_ROLES, string>
  )
)

const onAddRole = async ({
  id,
  role
}: {
  id: number
  role: PETBOARDING_ACCOUNT_ROLES
}) => {
  try {
    await accountAddRoleMutation({ id, role })

    await executeAccounts()
  } catch (e) {
    console.error(e)
  }
}

const onRemoveRole = async ({
  id,
  role
}: {
  id: number
  role: PETBOARDING_ACCOUNT_ROLES
}) => {
  try {
    await accountRemoveRoleMutation({ id, role })

    await executeAccounts()
  } catch (e) {
    console.error(e)
  }
}

onMounted(async () => {
  await executeAccounts()
})
</script>
