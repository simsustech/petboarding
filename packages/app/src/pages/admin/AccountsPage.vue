<template>
  <!-- The account list: one head band, then one band that owns the table. It was a bare table on
       the page's own padding, so a failed request and an empty account list looked the same. -->
  <q-page class="q-page--flush">
    <page-header :title="lang.accounts.title" :context="lang.administrator">
      <template #actions>
        <q-btn
          outline
          no-caps
          icon="i-mdi-key"
          data-testid="reset-password"
          :label="lang.accounts.resetPassword"
          @click="openResetDialog"
        />
        <q-btn
          unelevated
          no-caps
          color="primary"
          icon="i-mdi-account-plus"
          data-testid="create-account"
          :label="lang.accounts.create"
          @click="openCreateDialog"
        />
      </template>
    </page-header>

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

  <!-- Two decisions with their own fields, so each is a dialog rather than a share of one: an account
       that does not exist yet, and a credential for one that does. -->
  <responsive-dialog
    ref="createDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="createAccount"
  >
    <q-form ref="createFormRef" greedy @submit="submitCreate">
      <div class="column gap-3">
        <q-input
          v-model="create.email"
          dense
          outlined
          type="email"
          :label="lang.accounts.email"
          data-testid="create-email"
          lazy-rules
          :rules="[(val) => Boolean(val) || lang.accounts.required]"
        />
        <q-input
          v-model="create.name"
          dense
          outlined
          :label="lang.accounts.name"
          data-testid="create-name"
          lazy-rules
          :rules="[(val) => Boolean(val) || lang.accounts.required]"
        />
        <q-select
          v-model="create.roles"
          dense
          outlined
          multiple
          emit-value
          map-options
          :label="lang.accounts.rolesLabel"
          data-testid="create-roles"
          :options="roleOptions"
        />
        <q-input
          v-model="create.password"
          dense
          outlined
          type="password"
          :label="lang.accounts.password"
          data-testid="create-password"
          lazy-rules
          :rules="[
            (val) => (val?.length ?? 0) >= 8 || lang.accounts.passwordRule
          ]"
        />
      </div>
    </q-form>
  </responsive-dialog>

  <responsive-dialog
    ref="resetDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="resetPassword"
  >
    <q-form ref="resetFormRef" greedy @submit="submitReset">
      <div class="column gap-3">
        <q-input
          v-model="reset.email"
          dense
          outlined
          type="email"
          :label="lang.accounts.email"
          data-testid="reset-email"
          lazy-rules
          :rules="[(val) => Boolean(val) || lang.accounts.required]"
        />
        <q-input
          v-model="reset.password"
          dense
          outlined
          type="password"
          :label="lang.accounts.password"
          data-testid="reset-password-field"
          lazy-rules
          :rules="[
            (val) => (val?.length ?? 0) >= 8 || lang.accounts.passwordRule
          ]"
        />
      </div>
    </q-form>
  </responsive-dialog>
</template>

<script lang="ts">
export default {
  name: 'AdminAccountsPage'
}
</script>

<script setup lang="ts">
import { AccountsTable } from '@simsustech/quasar-components/authentication'
import { computed, onMounted, ref } from 'vue'
import { QForm } from 'quasar'
import PageHeader from '../../components/shell/PageHeader.vue'
import SectionBand from '../../components/shell/SectionBand.vue'
import PageState from '../../components/States/PageState.vue'
import { useLang } from '../../lang/index.js'
import { PETBOARDING_ACCOUNT_ROLES } from '@petboarding/tools/constants'
import { ResponsiveDialog } from '@simsustech/quasar-components'
import { useQuasar } from 'quasar'
import { announce } from '../../announce.js'
import { useAdminGetAccountsQuery } from 'src/queries/admin/account.js'
import {
  useAdminAccountAddRoleMutation,
  useAdminAccountRemoveAddRoleMutation,
  useAdminCreateAccountMutation,
  useAdminResetAccountPasswordMutation
} from 'src/mutations/admin/account.js'

const lang = useLang()
const $q = useQuasar()

const { mutateAsync: createAccountMutation } = useAdminCreateAccountMutation()
const { mutateAsync: resetAccountMutation } =
  useAdminResetAccountPasswordMutation()

const roleOptions = computed(() =>
  Object.values(PETBOARDING_ACCOUNT_ROLES).map((role) => ({
    label: lang.value.account.roles[role],
    value: role
  }))
)
const createDialogRef = ref<typeof ResponsiveDialog>()
const createFormRef = ref<typeof QForm>()
const resetDialogRef = ref<typeof ResponsiveDialog>()
const resetFormRef = ref<typeof QForm>()
const create = ref({
  email: '',
  name: '',
  roles: [] as PETBOARDING_ACCOUNT_ROLES[],
  password: ''
})
const reset = ref({ email: '', password: '' })

const openCreateDialog = () => {
  create.value = { email: '', name: '', roles: [], password: '' }
  createDialogRef.value?.functions.open()
}
const openResetDialog = () => {
  reset.value = { email: '', password: '' }
  resetDialogRef.value?.functions.open()
}

const submitCreate = async () => {
  const valid = await createFormRef.value?.validate()
  if (!valid) return
  createDialogRef.value?.functions.submit()
}
const submitReset = async () => {
  const valid = await resetFormRef.value?.validate()
  if (!valid) return
  resetDialogRef.value?.functions.submit()
}

const createAccount = async ({
  done
}: {
  done: (success?: boolean) => void
}) => {
  try {
    await createAccountMutation({ ...create.value })
    announce(lang.value.accounts.accountCreated(create.value.email))
    // Closing is the dialog's own answer to `done`: calling a `close` the kit dialog does not
    // expose threw here and left the dialog open with the account already created.
    await executeAccounts()
    done(true)
  } catch (error) {
    // The API's sentence, not a generic failure: a duplicate email says which address clashed.
    announce(error instanceof Error ? error.message : String(error), 'negative')
    done(false)
  }
}

const resetPassword = async ({
  done
}: {
  done: (success?: boolean) => void
}) => {
  try {
    await resetAccountMutation({
      email: reset.value.email,
      password: reset.value.password
    })
    announce(lang.value.accounts.passwordReset)
    done(true)
  } catch (error) {
    announce(error instanceof Error ? error.message : String(error), 'negative')
    done(false)
  }
}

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
