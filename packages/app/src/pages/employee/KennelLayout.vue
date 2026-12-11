<template>
  <!--
    The board is a page like any other: a header that owns the day and its controls, then bands. It
    had been a bare toolbar on the padding, a legend that wrapped into two ragged columns, and thirty
    118px cards for kennels that were mostly empty — a thousand pixels of grey to say "free".
  -->
  <q-page class="q-page--flush">
    <page-header :title="lang.kennellayout.title">
      <template #actions>
        <!-- The field is the page's date control, not an inline cell: it keeps the control's
             own height and needs room for `DD-MM-YYYY` plus both icons (10rem clipped the
             year and pushed the value out of its outline). -->
        <date-input
          v-model="selectedDate"
          class="w-[190px] shrink-0"
          hide-bottom-space
          format="DD-MM-YYYY"
          clearable
          :date="{ noUnset: true, firstDayOfWeek: '1' }"
          :icons="{ event: 'i-mdi-event', clear: 'i-mdi-clear' }"
        />
        <q-btn
          flat
          dense
          no-caps
          :label="lang.kennellayout.labels.today"
          @click="setToToday"
        />
        <!-- A phone header has room for the date, Today and print; Tomorrow stays a small-screen
             omission rather than a wrapped row (measured 353 > 343 at 375). -->
        <q-btn
          flat
          dense
          no-caps
          class="gt-xs"
          :label="lang.kennellayout.labels.tomorrow"
          @click="setToTomorrow"
        />
        <q-btn
          outline
          dense
          icon="i-mdi-printer"
          :aria-label="lang.kennellayout.labels.print"
          :to="`/print/kennellayout/${selectedDate}`"
        />
      </template>
    </page-header>

    <!-- A rejected board is not an empty board: the grid would render every kennel as free. The
         failure takes the grid's place and offers the retry; the assignment toast stays what it was,
         a transient result the page already reflects. -->
    <page-state
      v-if="failed"
      state="error"
      :error="errorMessage"
      @retry="retryAll"
    />
    <page-state v-else-if="isLoading" state="loading" :rows="8" />

    <template v-else>
      <div class="px-6 pt-3">
        <pet-legend />
      </div>

      <section-band
        id="waitlist"
        :title="lang.kennellayout.dialog.waitlist"
        :count="waitingPets.length"
      >
        <div class="flex flex-wrap items-center gap-2 px-3 py-2.5">
          <pet-chip
            v-for="pet in waitingPets"
            :id="`pet${pet.id}`"
            :key="pet.id"
            :model-value="pet"
            :class="getPetChipClasses(pet)"
            :overline="getOverline(pet)"
            show-image
            show-last-name
            show-full-last-name
            show-badge
            :on-open-pet="true"
            clickable
            tabindex="0"
            @click="openPicker(pet)"
            @keydown.enter.prevent="openPicker(pet)"
            @keydown.space.prevent="openPicker(pet)"
            @open-pet="openPet"
          />
          <span
            v-if="!waitingPets.length"
            class="text-[13px] text-on-surface-variant"
            >{{ lang.kennellayout.messages.nobodyWaiting }}</span
          >
        </div>
      </section-band>

      <section-band
        v-for="building in buildings"
        :key="building.id"
        :title="building.name ?? ''"
      >
        <template #actions>
          <!-- A building with no kennels yet has nothing to count: "0 of 0 free" reads as a
             result where the band below already says the real fact. -->
          <span
            v-if="building.kennels?.length"
            class="font-mono text-[10.5px] text-[var(--q-on-surface-variant)]"
            >{{ freeSummary(building) }}</span
          >
        </template>
        <div
          v-if="building.kennels?.length"
          class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-px bg-[var(--q-outline-variant)]"
        >
          <div
            v-for="kennel in building.kennels"
            :key="kennel.id"
            :id="`kennel${kennel.id}`"
            class="bg-[var(--q-surface)] px-2 py-1.5 overflow-hidden"
            :class="
              occupantsOf(kennel.id).length ? 'min-h-[52px]' : 'min-h-[38px]'
            "
          >
            <div class="flex items-baseline justify-between gap-2">
              <span class="truncate text-[13px] font-[600]">{{
                kennel.name
              }}</span>
              <span
                v-if="!occupantsOf(kennel.id).length"
                class="font-mono text-[10.5px] text-[var(--q-on-surface-variant)]"
                >{{ lang.kennellayout.dialog.free }}</span
              >
            </div>
            <pet-chip
              v-for="pet in occupantsOf(kennel.id)"
              :id="`pet${pet.id}`"
              :key="pet.id"
              :model-value="pet"
              :class="getPetChipClasses(pet)"
              :overline="getOverline(pet)"
              show-last-name
              show-badge
              compact
              :on-open-pet="true"
              clickable
              tabindex="0"
              @click="openPicker(pet)"
              @keydown.enter.prevent="openPicker(pet)"
              @keydown.space.prevent="openPicker(pet)"
              @open-pet="openPet"
            />
          </div>
        </div>
        <div v-else class="px-3 py-4 text-[13px] text-on-surface-variant">
          {{ lang.kennellayout.dialog.noKennels }}
        </div>
      </section-band>

      <!-- A board with no buildings yet says so in words: the list above is empty because nothing
         exists, not because nothing is placed today. -->
      <section-band v-if="!buildings?.length" :title="lang.kennellayout.title">
        <div class="px-3 py-4 text-[13px] text-on-surface-variant">
          {{ lang.kennellayout.dialog.noBuildings }}
        </div>
      </section-band>
    </template>

    <responsive-dialog
      ref="pickerDialogRef"
      display
      :title="pickerTitle"
      :icons="{ close: 'i-mdi-close' }"
    >
      <kennel-picker-dialog
        v-if="pickedPetKennel"
        :pet-kennel="pickedPetKennel"
        :buildings="buildings"
        :pet-kennels="internalPetKennels"
        @select="onSelectKennel"
      />
    </responsive-dialog>
  </q-page>
</template>

<script setup lang="ts">
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { extend, Notify, date as dateUtil } from 'quasar'
import { useLang } from '../../lang/index.js'
import { onBeforeRouteUpdate, useRoute, useRouter } from 'vue-router'
import { DateInput } from '@simsustech/quasar-components/form'
import PetChip from '../../components/pet/PetChip.vue'
import PetLegend from '../../components/pet/PetLegend.vue'
import { useEmployeeGetPetKennelsQuery } from '../../queries/employee/petKennel.js'
import { useEmployeeGetBuildingsQuery } from '../../queries/employee/building.js'
import {
  useEmployeeSetBookingPetKennelForDateMutation,
  useEmployeeSetDaycareDatePetKennelMutation
} from '../../mutations/employee/petKennel.js'
import type { PetKennel } from '../../configuration.js'
import {
  PET_CHIP_BADGE_COLORS,
  PET_DAY_TYPE_COLORS
} from '../../configuration.js'
import KennelPickerDialog from '../../components/kennelLayout/KennelPickerDialog.vue'
import PageHeader from '../../components/shell/PageHeader.vue'
import PageState from '../../components/States/PageState.vue'
import SectionBand from '../../components/shell/SectionBand.vue'
import { ResponsiveDialog } from '@simsustech/quasar-components'
import { usePublicGetOpeningTimesQuery } from 'src/queries/public.js'

const lang = useLang()

const router = useRouter()
const route = useRoute()

onBeforeRouteUpdate((to) => {
  if (to.params.date && !Array.isArray(to.params.date)) {
    selectedDate.value = to.params.date
  }
})
const internalPetKennels = ref<PetKennel[]>([])

const {
  buildings,
  refetch: executeBuildings,
  error: buildingsError,
  isLoading: buildingsLoading
} = useEmployeeGetBuildingsQuery()
const {
  petKennels,
  refetch: executePets,
  selectedDate,
  error: petKennelsError,
  isLoading: petKennelsLoading
} = useEmployeeGetPetKennelsQuery()
selectedDate.value = !Array.isArray(route.params.date)
  ? route.params.date
  : new Date().toISOString().slice(0, 10)
const { openingTimes } = usePublicGetOpeningTimesQuery()

// Both queries feed the board — the buildings are its shape, the placements are its contents — so
// either failure blanks it, and the retry asks both. The opening times only decorate a chip's
// overline; they cannot hide a kennel that no longer exists.
const failed = computed(
  () => buildingsError.value !== null || petKennelsError.value !== null
)
const errorMessage = computed(() => {
  const error = (buildingsError.value ?? petKennelsError.value) as Error | null
  return error?.message ?? undefined
})
const isLoading = computed(
  () => buildingsLoading.value || petKennelsLoading.value
)
const retryAll = async () => {
  await Promise.all([executeBuildings(), executePets()])
}

// Keep the URL in step with the date field. Without this the picker/field changed
// the queried date but left `:date` at the old value, so the page could not be
// bookmarked, shared or reloaded for the day the user was actually looking at
// (and a back/forward step restored a stale date).
// Guarded both ways: only push when the values genuinely differ, and only for a
// date-shaped value — the field is clearable, and `to.params.date` may be absent
// while the input is momentarily empty.
watch(selectedDate, (value) => {
  if (!value) return
  const current = !Array.isArray(route.params.date) ? route.params.date : ''
  if (value === current) return
  // `replace`, not `push`: adjusting the date refines the current view rather
  // than navigating somewhere new. Pushing stacked a history entry per edit,
  // which made Back land on a half-edited date and left Forward dead.
  router.replace({
    name: 'employeekennellayout',
    params: { date: value }
  })
})

const { mutateAsync: setBookingPetKennelForDateMutation } =
  useEmployeeSetBookingPetKennelForDateMutation()
const { mutateAsync: setDaycareDatePetKennelMutation } =
  useEmployeeSetDaycareDatePetKennelMutation()

watch(
  () => petKennels.value,
  () => {
    if (petKennels.value)
      internalPetKennels.value = petKennels.value.map((val) => extend({}, val))
  }
)

const setPetKennel = async (petKennel: PetKennel) => {
  if (petKennel.bookingId) {
    await setBookingPetKennelForDateMutation({
      bookingId: petKennel.bookingId,
      petId: petKennel.id,
      date: selectedDate.value,
      kennelId: petKennel.kennelId
    })
  } else if (petKennel.daycareDateId) {
    await setDaycareDatePetKennelMutation(petKennel)
  }
  const internalPetKennelIndex = internalPetKennels.value.findIndex(
    (pet) => pet.id === petKennel.id
  )
  internalPetKennels.value[internalPetKennelIndex] = {
    ...internalPetKennels.value[internalPetKennelIndex],
    kennelId: petKennel.kennelId
  }
}

const setToToday = () => {
  router.push({
    name: 'employeekennellayout',
    params: {
      date: new Date().toISOString().slice(0, 10)
    }
  })
}

const setToTomorrow = () => {
  router.push({
    name: 'employeekennellayout',
    params: {
      date: dateUtil
        .addToDate(new Date(), { days: 1 })
        .toISOString()
        .slice(0, 10)
    }
  })
}

const openPet = (id: number) =>
  router.push({
    path: `/employee/pets/${id}`
  })

const pickedPetKennel = ref<PetKennel | null>(null)
const pickerDialogRef = ref<typeof ResponsiveDialog>()
// True while an assignment mutation is in flight (double-tap guard).
const assigning = ref(false)

// The dialog title names the *subject* ("Place name3"): the rows are about one
// pet, and a bare name doesn't say what the dialog is for.
const pickerTitle = computed(() =>
  pickedPetKennel.value
    ? lang.value.kennellayout.dialog.placeTitle.replace(
        '{pet}',
        pickedPetKennel.value.name ?? ''
      )
    : ''
)

const openPicker = (pet: PetKennel) => {
  pickedPetKennel.value = pet
  pickerDialogRef.value?.functions.open()
}

const onSelectKennel = async (kennelId: number | null) => {
  const picked = pickedPetKennel.value
  if (!picked) return
  if (kennelId === picked.kennelId) {
    // Same target as the current assignment — just close, no mutation.
    pickerDialogRef.value?.functions.close()
    return
  }

  // Guard concurrent taps: a second row tap while the first mutation is in
  // flight would race two assignments for the same pet.
  if (assigning.value) return
  assigning.value = true

  const previousKennelId = picked.kennelId
  const targetLabel =
    kennelId === null
      ? lang.value.kennellayout.dialog.waitlist
      : (buildings.value
          .flatMap((building) => building.kennels ?? [])
          .find((kennel) => kennel.id === kennelId)?.name ?? '')

  try {
    picked.kennelId = kennelId
    // Existing helper: booking-vs-daycare branching, mutation calls and the
    // optimistic local state update all live here (plan step 3 — reuse, not duplicate).
    await setPetKennel(picked)
    closePickerAndNotify(targetLabel, picked, previousKennelId)
  } catch (error) {
    // Roll the optimistic change back and keep the dialog open so the staff
    // member can retry instead of silently believing the pet moved.
    picked.kennelId = previousKennelId
    await executePets()
    Notify.create({
      message: lang.value.kennellayout.dialog.assignFailed,
      caption: error instanceof Error ? error.message : undefined,
      type: 'negative',
      timeout: 6000
    })
  } finally {
    assigning.value = false
  }
}

const closePickerAndNotify = (
  targetLabel: string,
  picked: PetKennel,
  previousKennelId: number | null
) => {
  pickerDialogRef.value?.functions.close()
  // No silent success: name the PET and the destination (a snackbar reading
  // just "Placed in 2" doesn't say which animal moved), and offer the one-tap
  // way back (ADR 005 removed drag, so a mis-tap is the likelier mistake).
  // The full last name is used here — the chip truncates it for width, but a
  // confirmation message has room and must not abbreviate the animal's name.
  const petLabel =
    `${picked.name ?? ''} ${picked.customer?.lastName ?? ''}`.trim()
  Notify.create({
    message: lang.value.kennellayout.dialog.assignDone
      .replace('{pet}', petLabel)
      .replace('{kennel}', targetLabel),
    color: 'positive',
    timeout: 6000,
    actions: [
      {
        label: lang.value.undo,
        color: 'white',
        handler: () => {
          picked.kennelId = previousKennelId
          setPetKennel(picked).catch(() => {
            executePets()
          })
        }
      }
    ]
  })
}

// One map for the whole board: the cells and the waitlist are the same list read two ways.
const byKennel = computed(() => {
  const map = new Map<number, PetKennel[]>()
  for (const pet of internalPetKennels.value) {
    if (pet.kennelId === null || pet.kennelId === undefined) continue
    const list = map.get(pet.kennelId)
    if (list) list.push(pet)
    else map.set(pet.kennelId, [pet])
  }
  return map
})
const occupantsOf = (kennelId: number) => byKennel.value.get(kennelId) ?? []
const waitingPets = computed(() =>
  internalPetKennels.value.filter(
    (pet) => pet.kennelId === null || pet.kennelId === undefined
  )
)
const freeIn = (building: { kennels?: { id: number }[] }) =>
  (building.kennels ?? []).filter((kennel) => !occupantsOf(kennel.id).length)
    .length
const freeSummary = (building: { kennels?: { id: number }[] }) =>
  lang.value.kennellayout.dialog.freeSummary
    .replace('{free}', String(freeIn(building)))
    .replace('{total}', String(building.kennels?.length ?? 0))

const getOverline = (pet: PetKennel) => {
  if (pet.arrivalTimeId)
    return `+ ${openingTimes.value?.find((openingTime) => openingTime.id === pet.arrivalTimeId)?.name}`

  if (pet.departureTimeId)
    return `- ${openingTimes.value?.find((openingTime) => openingTime.id === pet.departureTimeId)?.name}`

  return ''
}

const getPetChipClasses = (petKennel: PetKennel) => {
  if (petKennel.bookingId) return `bg-${PET_DAY_TYPE_COLORS.booking}`
  if (petKennel.daycareDateId) return `bg-${PET_DAY_TYPE_COLORS.daycare}`
}

onMounted(async () => {
  await executeBuildings()
  await executePets()
})
</script>
