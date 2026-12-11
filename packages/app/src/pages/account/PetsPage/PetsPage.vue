<template>
  <!-- The customer's own pets: a list, so it gets a band that counts them and says when there are
       none. The card keeps its own grammar — the frame around it is what changed. -->
  <q-page class="q-page--flush">
    <page-header :title="lang.pet.title" />

    <!-- A failed request is a page-level fact: an empty band would read as "you have no pets". -->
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

    <!-- Pets hang off the contact people the customer registered; without them the band says where
         the prerequisite is instead of counting zero. -->
    <section-band
      v-else-if="!contactPeopleData?.length"
      :title="lang.pet.title"
    >
      <div class="px-3 py-6 text-center text-[13px] text-on-surface-variant">
        <router-link class="q-link" to="/account/contactpeople">{{
          lang.pet.messages.addContactPeople
        }}</router-link>
      </div>
    </section-band>

    <section-band v-else :title="lang.pet.title" :count="data?.length ?? 0">
      <div
        v-if="data?.length"
        class="grid grid-cols-1 gap-3 p-3 lg:grid-cols-2 xl:grid-cols-3"
      >
        <pet-card
          v-for="pet in data"
          :key="pet.id"
          :model-value="pet"
          :categories="categories"
          @update="openUpdateDialog"
        />
      </div>
      <div
        v-else
        class="px-3 py-6 text-center text-[13px] text-on-surface-variant"
      >
        {{ lang.listPages.noPets }}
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
    <template #title>{{ lang.pet.editTitle }}</template>
    <pet-form
      ref="updatePetFormRef"
      use-food
      :categories="categories"
      @submit="updatePet"
    ></pet-form>
  </responsive-dialog>
  <responsive-dialog
    ref="createDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="create"
  >
    <template #title>{{ lang.pet.addTitle }}</template>
    <pet-form
      ref="createPetFormRef"
      use-food
      :categories="categories"
      @submit="createPet"
    ></pet-form>
  </responsive-dialog>
</template>

<script lang="ts">
export default {
  name: 'AccountPetsPage'
}
</script>

<script setup lang="ts">
import { ref, nextTick, onMounted, inject, computed } from 'vue'
import { ResourcePage, ResponsiveDialog } from '@simsustech/quasar-components'
import PetForm from '../../../components/pet/PetForm.vue'
import PetCard from '../../../components/pet/PetCard.vue'
import PageHeader from '../../../components/shell/PageHeader.vue'
import SectionBand from '../../../components/shell/SectionBand.vue'
import PageState from '../../../components/States/PageState.vue'
import { useLang } from '../../../lang/index.js'
import { announce } from '../../../announce.js'
import { extend } from 'quasar'
import { useQuasar } from 'quasar'

import { EventBus } from 'quasar'
import { useAccountGetContactPeopleQuery } from 'src/queries/account/contactperson.js'
import { useAccountGetPetsQuery } from 'src/queries/account/pet.js'
import { usePublicGetCategories } from 'src/queries/public.js'
import {
  useAccountCreatePetMutation,
  useAccountUpdatePetMutation
} from 'src/mutations/account/pet.js'

const bus = inject<EventBus>('bus')!
bus.on('account-open-pets-create-dialog', () => {
  if (openCreateDialog)
    openCreateDialog({
      done: () => {}
    })
})

const lang = useLang()
const $q = useQuasar()

const {
  contactPeople: contactPeopleData,
  refetch: executeContactPeople,
  status: contactPeopleStatus,
  error: contactPeopleError
} = useAccountGetContactPeopleQuery()
const {
  pets: data,
  refetch: execute,
  status: petsStatus,
  error: petsError
} = useAccountGetPetsQuery()
const {
  categories,
  refetch: executeCategories,
  status: categoriesStatus,
  error: categoriesError
} = usePublicGetCategories()

const { mutateAsync: createPetMutation } = useAccountCreatePetMutation()
const { mutateAsync: updatePetMutation } = useAccountUpdatePetMutation()

/**
 * Three requests fill one page: the contact people decide whether pets can exist, the pets are the
 * list, the categories name each pet's category. Any of them failing is a page-level fact.
 */
const failedEntry = computed(() =>
  [
    { status: contactPeopleStatus.value, error: contactPeopleError.value },
    { status: petsStatus.value, error: petsError.value },
    { status: categoriesStatus.value, error: categoriesError.value }
  ].find((entry) => entry.status === 'error')
)
const failed = computed(() => Boolean(failedEntry.value))
const pending = computed(
  () =>
    contactPeopleStatus.value === 'pending' ||
    petsStatus.value === 'pending' ||
    categoriesStatus.value === 'pending'
)
const errorMessage = computed(() => {
  const error = failedEntry.value?.error
  return error instanceof Error ? error.message : undefined
})

const retry = async () => {
  await executeContactPeople()
  await executeCategories()
  await execute()
}

const updatePetFormRef = ref<typeof PetForm>()
const createPetFormRef = ref<typeof PetForm>()
const updateDialogRef = ref<typeof ResponsiveDialog>()
const createDialogRef = ref<typeof ResponsiveDialog>()

const openUpdateDialog: InstanceType<
  typeof ResourcePage
>['$props']['onUpdate'] = ({ data }) => {
  updateDialogRef.value?.functions.open()
  nextTick(() => {
    updatePetFormRef.value?.functions.setValue(data)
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
  updatePetFormRef.value?.functions.submit({ done: afterUpdate })
}

const create: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = async ({ done }) => {
  const afterCreate = (success?: boolean) => {
    done(success)
    execute()
  }
  createPetFormRef.value?.functions.submit({ done: afterCreate })
}

const updatePet: InstanceType<typeof PetForm>['$props']['onSubmit'] = async ({
  pet,
  done
}) => {
  pet = extend(true, {}, pet)
  delete pet.customerId

  try {
    await updatePetMutation(pet)

    done()
    await execute()
    announce(lang.value.listPages.savedPet)
    $q.notify({
      type: 'positive',
      message: lang.value.listPages.savedPet
    })
  } catch (e) {
    $q.notify({
      type: 'negative',
      message: lang.value.listPages.saveFailed
    })
  }
}

const createPet: InstanceType<typeof PetForm>['$props']['onSubmit'] = async ({
  pet,
  done
}) => {
  delete pet.customerId

  try {
    await createPetMutation(pet)

    done()
    await execute()
    announce(lang.value.listPages.savedPet)
    $q.notify({
      type: 'positive',
      message: lang.value.listPages.savedPet
    })
  } catch (e) {
    $q.notify({
      type: 'negative',
      message: lang.value.listPages.saveFailed
    })
  }
}

onMounted(async () => {
  await executeContactPeople()
  await executeCategories()
  await execute()
})
</script>
