<template>
  <!-- The page is the section's index: it says what exists, and the search narrows it. It used to open
       on one 55px field and a sentence, which only served somebody who already knew a pet's name. -->
  <q-page class="q-page--flush">
    <page-header
      :title="lang.pet.title"
      :context="ids.length ? undefined : lang.listPages.emptyPets"
    >
      <template #actions>
        <!-- The desk takes a booking by phone, so the pet arrives with the customer: the create
             control is the pair's entry point and sits on the head band beside the search. -->
        <q-btn
          flat
          dense
          no-caps
          :label="lang.pet.addTitle"
          icon="i-mdi-add"
          data-testid="create-pet"
          @click="openCreatePetDialog"
        />
        <pet-select
          class="w-72"
          outlined
          dense
          hide-bottom-space
          :model-value="ids"
          multiple
          clearable
          @update:model-value="setParam"
        >
          <template #prepend> <q-icon name="i-mdi-search" /> </template>
        </pet-select>
      </template>
    </page-header>

    <!-- A rejected request is not "no pets": the page says which it is, and the empty answer
         distinguishes "nothing matched the search" from "no pets yet". -->
    <page-state
      v-if="failed"
      state="error"
      :error="errorMessage"
      @retry="retryAll"
    />
    <page-state v-else-if="isLoading" state="loading" :rows="6" />
    <page-state
      v-else-if="!shown.length"
      :state="ids.length ? 'empty' : 'empty-first'"
      @clear-filters="clearFilters"
    />

    <section-band v-else :title="lang.pet.title" :count="shown.length">
      <template #actions>
        <q-btn
          v-if="ids.length"
          flat
          dense
          no-caps
          icon="i-mdi-chevron-left"
          :label="lang.listPages.allPets"
          data-testid="pets-back"
          @click="setParam([])"
        />
        <q-btn
          v-if="!ids.length && canLoadMore"
          flat
          dense
          no-caps
          icon="i-mdi-chevron-down"
          :label="lang.more"
          data-testid="pets-more"
          @click="loadMore"
        />
      </template>

      <!-- One line per pet while browsing; the full card for the pets a search or a link selected.
           A card is a record, not a list item: nine cards of every field was 3,400px of page for seven
           pets, and it answered "what does this pet's record say" before "which pet is this". -->
      <div v-if="!ids.length && shown.length" data-testid="pets-list">
        <pet-row
          v-for="pet in shown"
          :key="pet.id"
          :model-value="pet"
          @click="setParam([pet.id])"
        />
      </div>

      <div
        v-else-if="shown.length"
        class="grid grid-cols-1 gap-3 p-3 lg:grid-cols-2"
        data-testid="pets-cards"
      >
        <pet-card
          v-for="pet in shown"
          :key="pet.id"
          :model-value="pet"
          :categories="categories"
          use-rating
          use-comments
          show-add-vaccination
          show-relations
          :allow-delete="user?.roles.includes('administrator')"
          @update:model-value="() => execute()"
          @add:vaccination="openCreateVaccinationDialog"
          @update:vaccination="openUpdateVaccinationDialog"
          @update="openUpdatePetDialog"
          @open-customer="openCustomer"
          @delete="deletePet"
          :show-alerts="true"
        />
      </div>
    </section-band>
  </q-page>

  <responsive-dialog
    ref="updatePetDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="update"
  >
    <template #title>{{ lang.pet.editTitle }}</template>
    <pet-form
      ref="updatePetFormRef"
      :categories="categories"
      use-comments
      use-food
      use-rating
      use-category
      use-deceased
      @submit="updatePet"
    ></pet-form>
  </responsive-dialog>

  <responsive-dialog
    ref="createPetDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="submitCreatePet"
  >
    <template #title>{{ lang.pet.addTitle }}</template>
    <!-- A pet belongs to a customer, and the desk is the one holding the customer: the picker is
         the form's first field, not a page-level filter, and the id it returns is the input the
         procedure scopes the new record by. -->
    <customer-select
      v-model="createPetCustomerId"
      class="q-mb-md"
      outlined
      dense
      required
      hide-bottom-space
      :filtered-options="filteredCustomers"
      @filter="onFilterCustomers"
    >
      <template #prepend><q-icon name="i-mdi-search" /></template>
    </customer-select>
    <pet-form
      ref="createPetFormRef"
      :categories="categories"
      use-comments
      use-food
      use-rating
      @submit="createPet"
    ></pet-form>
  </responsive-dialog>

  <responsive-dialog
    ref="createVaccinationDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="submitVaccination"
  >
    <vaccination-form
      ref="createVaccinationFormRef"
      @submit="createVaccination"
    />
  </responsive-dialog>

  <responsive-dialog
    ref="updateVaccinationDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="submitUpdateVaccination"
  >
    <vaccination-form
      ref="updateVaccinationFormRef"
      @submit="updateVaccination"
    />
  </responsive-dialog>
</template>

<script lang="ts">
export default {
  name: 'EmployeePetsPage'
}
</script>

<script setup lang="ts">
import { computed, ref, onMounted, nextTick } from 'vue'
import PetSelect from '../../components/employee/PetSelect.vue'
import CustomerSelect from '../../components/employee/CustomerSelect.vue'
import PetRow from 'src/components/pet/PetRow.vue'
import PetCard, {
  type OpenCustomerHandler,
  type DeleteHandler
} from '../../components/pet/PetCard.vue'
import PetForm from '../../components/pet/PetForm.vue'
import { ResponsiveDialog } from '@simsustech/quasar-components'
import { extend, useQuasar } from 'quasar'
import { onBeforeRouteUpdate, useRoute, useRouter } from 'vue-router'
import VaccinationForm from '../../components/vaccination/VaccinationForm.vue'
import { useLang } from '../../lang/index.js'
import { announce } from '../../announce.js'
import PageHeader from 'src/components/shell/PageHeader.vue'
import PageState from 'src/components/States/PageState.vue'
import SectionBand from 'src/components/shell/SectionBand.vue'
import { user } from '../../oauth.js'
import {
  useEmployeeGetPetsQuery,
  useEmployeeListPetsQuery
} from 'src/queries/employee/pet.js'
import { useEmployeeSearchCustomersQuery } from 'src/queries/employee/customer.js'
import { usePublicGetCategories } from 'src/queries/public.js'
import {
  useEmployeeDeletePetMutation,
  useEmployeeCreatePetMutation,
  useEmployeeUpdatePetMutation
} from 'src/mutations/employee/pet.js'
import {
  useEmployeeCreateVaccinationMutation,
  useEmployeeUpdateVaccinationMutation
} from 'src/mutations/employee/vaccination.js'
import { Pet } from '@petboarding/api/zod'

export type WithRequired<T, K extends keyof T> = T & { [P in K]-?: T[P] }

const route = useRoute()
const router = useRouter()
const $q = useQuasar()
const lang = useLang()

onBeforeRouteUpdate((to) => {
  if (to.params.ids && Array.isArray(to.params.ids)) {
    ids.value = to.params.ids.map((id) => Number(id))
  }
})

const setParam = (ids: number[]) => router.push({ params: { ids } })

const {
  pets: data,
  refetch: execute,
  ids,
  error: idsError,
  isLoading: idsLoading
} = useEmployeeGetPetsQuery()
ids.value = ((route.params.ids as string[]) || []).map((id) => Number(id))

// Two queries, one list: the ids the route names when it names any (a search, or a link from a
// customer), the newest pets otherwise. `show-alerts` and the vaccination dialogs keep working on both.
const listQuery = useEmployeeListPetsQuery()
const shown = computed(() =>
  ids.value.length ? (data.value ?? []) : (listQuery.pets.value ?? [])
)

// The failure that matters is whichever of the two list queries is reading for this route; the
// categories feed the cards and cannot blank a list that rendered from its own answer.
const listError = computed(() =>
  ids.value.length ? idsError.value : listQuery.error.value
)
const failed = computed(() => listError.value !== null)
const errorMessage = computed(
  () => (listError.value as Error | null)?.message ?? undefined
)
const isLoading = computed(() =>
  ids.value.length ? idsLoading.value : listQuery.isLoading.value
)
// The page's only filter is the route's ids; clearing them returns to the index list.
const clearFilters = () => setParam([])
const canLoadMore = computed(
  () => (listQuery.pets.value?.length ?? 0) >= listQuery.limit.value
)
const loadMore = () => {
  listQuery.offset.value += listQuery.limit.value
}

const { categories, refetch: executeCategories } = usePublicGetCategories()
const retryAll = async () => {
  await Promise.all([execute(), listQuery.refetch(), executeCategories()])
}
const { mutateAsync: updatePetMutation } = useEmployeeUpdatePetMutation()
const { mutateAsync: createPetMutation } = useEmployeeCreatePetMutation()
const { mutateAsync: deletePetMutation } = useEmployeeDeletePetMutation()
const { mutateAsync: createVaccinationMutation } =
  useEmployeeCreateVaccinationMutation()
const { mutateAsync: updateVaccinationMutation } =
  useEmployeeUpdateVaccinationMutation()

const createPetDialogRef = ref<typeof ResponsiveDialog>()
const createPetFormRef = ref<typeof PetForm>()
const createPetCustomerId = ref<number | null>(null)

const {
  customers: filteredCustomers,
  searchPhrase: customerSearchPhrase,
  customerIds,
  refetch: refetchSearchCustomers
} = useEmployeeSearchCustomersQuery()
const onFilterCustomers: InstanceType<
  typeof CustomerSelect
>['$props']['onFilter'] = async ({ searchPhrase, ids, done }) => {
  customerSearchPhrase.value = searchPhrase
  customerIds.value = ids

  if (done) done()
}

const openCreatePetDialog = () => {
  createPetCustomerId.value = null
  createPetDialogRef.value?.functions.open()
}
const submitCreatePet: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = ({ done }) => {
  createPetFormRef.value?.functions.submit({ done })
}
const createPet: InstanceType<typeof PetForm>['$props']['onSubmit'] = async ({
  pet,
  done
}) => {
  if (!createPetCustomerId.value) {
    done(false)
    $q.notify({
      type: 'negative',
      message: lang.value.customer.messages.selectCustomer
    })
    return
  }

  try {
    const created = await createPetMutation({
      ...pet,
      customerId: createPetCustomerId.value
    })

    done()
    createPetDialogRef.value?.functions.close()
    await listQuery.refetch()
    announce(lang.value.listPages.savedPet)
    $q.notify({ type: 'positive', message: lang.value.listPages.savedPet })

    // The record, not the list: the desk just typed this pet and the customer it belongs to.
    if (created?.id) setParam([Number(created.id)])
  } catch (e) {
    done(false)
    $q.notify({ type: 'negative', message: lang.value.serverError })
  }
}

const updatePetDialogRef = ref<typeof ResponsiveDialog>()
const updatePetFormRef = ref<typeof PetForm>()
const openUpdatePetDialog: InstanceType<
  typeof PetCard
>['$props']['onUpdate'] = ({ data }) => {
  updatePetDialogRef.value?.functions.open()
  nextTick(() => {
    updatePetFormRef.value?.functions.setValue(data)
  })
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
  } catch (e) {
    done(false)
    $q.notify({ type: 'negative', message: lang.value.serverError })
  }
}

const createVaccinationDialogRef = ref<typeof ResponsiveDialog>()
const createVaccinationFormRef = ref<typeof VaccinationForm>()
const openCreateVaccinationDialog: InstanceType<
  typeof PetCard
>['$props']['onAdd:vaccination'] = ({ data }) => {
  createVaccinationDialogRef.value?.functions.open()
  nextTick(() => {
    createVaccinationFormRef.value?.functions.setValue({
      petId: data.id,
      species: data.species
    })
  })
}
const submitVaccination: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = ({ done }) => {
  createVaccinationFormRef.value?.functions.submit({ done })
}
const createVaccination: InstanceType<
  typeof VaccinationForm
>['$props']['onSubmit'] = async ({ data, done }) => {
  const vaccination = extend(true, {}, data)

  try {
    await createVaccinationMutation(vaccination)

    done()
    await execute()
  } catch (e) {
    done(false)
    $q.notify({ type: 'negative', message: lang.value.serverError })
  }
}

const updateVaccinationDialogRef = ref<typeof ResponsiveDialog>()
const updateVaccinationFormRef = ref<typeof VaccinationForm>()
const openUpdateVaccinationDialog: InstanceType<
  typeof PetCard
>['$props']['onUpdate:vaccination'] = ({ data }) => {
  updateVaccinationDialogRef.value?.functions.open()
  nextTick(() => {
    updateVaccinationFormRef.value?.functions.setValue({
      id: data.id,
      petId: data.petId,
      types: data.types,
      expirationDate: data.expirationDate,
      image: data.image,
      species: data.species
    })
  })
}
const submitUpdateVaccination: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = ({ done }) => {
  updateVaccinationFormRef.value?.functions.submit({ done })
}
const updateVaccination: InstanceType<
  typeof VaccinationForm
>['$props']['onSubmit'] = async ({ data, done }) => {
  const vaccination = extend(true, {}, data)

  try {
    await updateVaccinationMutation(vaccination)

    done()
    await execute()
  } catch (e) {
    done(false)
    $q.notify({ type: 'negative', message: lang.value.serverError })
  }
}

const openCustomer: OpenCustomerHandler = ({ id }) =>
  router.push(`/employee/customers/${id}`)

const deletePet: InstanceType<typeof PetCard>['$props']['onDelete'] = ({
  data,
  done
}) => {
  $q.dialog({
    message: `${lang.value.pet.messages.delete}<br />
    <b>${data.name} ${data.customer?.lastName}- ${data.breed}</b>`,
    html: true,
    cancel: true,
    prompt: {
      model: '',
      type: 'text',
      isValid: (val) => val.toLowerCase() === data.name.toLowerCase()
    }
  }).onOk(async (prompt) => {
    if (data.id) {
      try {
        await deletePetMutation({
          id: data.id
        })

        done()
        // The index this returns to draws the cached list: `setParam` only changes the ids, so the
        // deleted pet stayed on the page until a later refetch. Refetch the list the index reads.
        await listQuery.refetch()
        setParam(ids.value.filter((id) => id !== data.id))
      } catch (e) {
        done(false)
        $q.notify({ type: 'negative', message: lang.value.serverError })
      }
    }
  })
}

onMounted(async () => {
  await executeCategories()
  // The create dialog's picker answers from a search, so it needs the same empty-phrase request the
  // page's own record queries issue on mount.
  await refetchSearchCustomers()
  if (route.params.ids) {
    execute()
  }
})
</script>
