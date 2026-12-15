<template>
  <!-- The customer's own pets: a list, so it gets a band that counts them and says when there are
       none. The card keeps its own grammar — the frame around it is what changed. -->
  <q-page class="q-page--flush">
    <page-header :title="lang.pet.title">
      <template #actions>
        <q-btn
          outline
          no-caps
          icon="i-mdi-add"
          data-testid="create-pet"
          :disable="!customerData"
          :label="
            customerData
              ? lang.account.overview.addPet
              : lang.listPages.prerequisiteCustomer
          "
          :aria-label="
            customerData
              ? lang.account.overview.addPet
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

    <!-- The list is the page: a missing contact person is not a missing pet, so the band never
         stands between a customer and their first pet. -->
    <section-band
      v-else
      :title="lang.account.overview.pets"
      :count="data?.length ?? 0"
    >
      <div
        v-if="data?.length"
        class="grid grid-cols-1 gap-3 p-3 lg:grid-cols-2"
      >
        <pet-card
          v-for="pet in data"
          :key="pet.id"
          :model-value="pet"
          :categories="categories"
          show-add-vaccination
          allow-delete
          @update="openUpdateDialog"
          :on-delete="deletePet"
          @add:vaccination="openVaccinationDialog"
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
    ref="vaccinationDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="createVaccination"
  >
    <template #title>{{ lang.pet.editTitle }}</template>
    <vaccination-form
      ref="createVaccinationFormRef"
      @submit="submitVaccination"
    />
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
import { ref, nextTick, onMounted, computed } from 'vue'
import { ResourcePage, ResponsiveDialog } from '@simsustech/quasar-components'
import PetForm from '../../../components/pet/PetForm.vue'
import VaccinationForm from '../../../components/vaccination/VaccinationForm.vue'
import PetCard from '../../../components/pet/PetCard.vue'
import PageHeader from '../../../components/shell/PageHeader.vue'
import SectionBand from '../../../components/shell/SectionBand.vue'
import PageState from '../../../components/States/PageState.vue'
import { useLang } from '../../../lang/index.js'
import { announce } from '../../../announce.js'
import { extend } from 'quasar'
import { useQuasar } from 'quasar'

import { useAccountGetPetsQuery } from 'src/queries/account/pet.js'
import { usePublicGetCategories } from 'src/queries/public.js'
import {
  useAccountCreatePetMutation,
  useAccountUpdatePetMutation
} from 'src/mutations/account/pet.js'
import { useUserCreateVaccinationMutation } from 'src/mutations/account/vaccination.js'
import { useAccountGetCustomerQuery } from 'src/queries/account/customer.js'
import { useAccountDeletePetMutation } from 'src/mutations/account/pet.js'

const lang = useLang()
const $q = useQuasar()

const { customer: customerData } = useAccountGetCustomerQuery()
const { mutateAsync: deletePetMutation } = useAccountDeletePetMutation()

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
const { mutateAsync: createVaccinationMutation } =
  useUserCreateVaccinationMutation()

/**
 * Three requests fill one page: the contact people decide whether pets can exist, the pets are the
 * list, the categories name each pet's category. Any of them failing is a page-level fact.
 */
const failedEntry = computed(() =>
  [
    { status: petsStatus.value, error: petsError.value },
    { status: categoriesStatus.value, error: categoriesError.value }
  ].find((entry) => entry.status === 'error')
)
const failed = computed(() => Boolean(failedEntry.value))
const pending = computed(
  () => petsStatus.value === 'pending' || categoriesStatus.value === 'pending'
)
const errorMessage = computed(() => {
  const error = failedEntry.value?.error
  return error instanceof Error ? error.message : undefined
})

const retry = async () => {
  await executeCategories()
  await execute()
}

const vaccinationDialogRef = ref<typeof ResponsiveDialog>()
const createVaccinationFormRef = ref<typeof VaccinationForm>()

/** The card asks for a certificate for the pet it holds; the form is filled with that pet's id. */
const openVaccinationDialog = ({ data }: { data: { id?: number } }) => {
  vaccinationDialogRef.value?.functions.open()
  nextTick(() => {
    createVaccinationFormRef.value?.functions.setValue({ petId: data.id })
  })
}

const createVaccination: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = async ({ done }) => {
  createVaccinationFormRef.value?.functions.submit({
    done: (success?: boolean) => {
      done(success)
      execute()
    }
  })
}

const submitVaccination: InstanceType<
  typeof VaccinationForm
>['$props']['onSubmit'] = async ({ vaccination, done }) => {
  try {
    await createVaccinationMutation(vaccination)
    announce({ type: 'positive', message: lang.value.pet.vaccination.title })
    done(true)
  } catch (error) {
    done(false)
    announce({ type: 'negative', message: (error as Error).message })
  }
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

/**
 * Removing a pet is a prompt, not a bare click: the pet's vaccinations and bookings hang off it, the
 * API refuses an id that is not the customer's own, and the record has no undo.
 */
const deletePet: InstanceType<typeof PetCard>['$props']['onDelete'] = ({
  data,
  done
}) => {
  $q.dialog({
    title: lang.value.listPages.deletePet,
    message: lang.value.listPages.deletePetConfirm(data.name),
    cancel: true,
    persistent: true
  }).onOk(async () => {
    try {
      await deletePetMutation({ id: data.id })
      done?.()
      await execute()
      $q.notify({ type: 'positive', message: lang.value.listPages.petDeleted })
    } catch {
      $q.notify({ type: 'negative', message: lang.value.serverError })
    }
  })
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
  await executeCategories()
  await execute()
})
</script>
