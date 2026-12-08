<template>
  <!--
    A record is read as a definition list: a fixed label measure on the left, values in a column on
    the right, two field pairs per line. Stacking each label above its value doubled the height of a
    ten-field record and left the eye scanning a column of equals.
  -->
  <div class="px-3 py-2">
    <q-rating
      v-if="modelValue.rating"
      :model-value="modelValue.rating"
      class="mb-1"
    />
    <dl
      class="grid grid-cols-[6.5rem_minmax(0,1fr)] sm:grid-cols-[7rem_minmax(0,1fr)_7rem_minmax(0,1fr)] gap-x-4 gap-y-1 text-[13px]"
    >
      <template v-for="field in fields" :key="field.label">
        <dt
          class="text-[11.5px] uppercase tracking-[0.09em] text-[var(--q-on-surface-variant)]"
        >
          {{ field.label }}
        </dt>
        <dd class="min-w-0 truncate" :title="field.value">
          {{ field.value || '—' }}
        </dd>
      </template>
    </dl>
    <div
      v-if="useComments && modelValue.comments"
      class="mt-2 pt-2 border-t border-[var(--q-outline-variant)] text-[13px]"
    >
      <span
        class="text-[11.5px] uppercase tracking-[0.09em] text-[var(--q-on-surface-variant)]"
        >{{ lang.customer.fields.comments }}</span
      >
      <p class="mt-1 whitespace-pre-line">{{ modelValue.comments }}</p>
    </div>
  </div>
</template>

<script lang="ts">
export default {
  name: 'CustomerCard'
}
</script>

<script setup lang="ts">
import type { Customer } from '@petboarding/api/zod'
import { useLang } from '../../lang/index.js'
import { computed, toRefs } from 'vue'

export interface Props {
  modelValue: Customer
  showEditButton?: boolean
  useComments?: boolean
}
const props = defineProps<Props>()

const emit = defineEmits<{
  (
    e: 'update',
    {
      data,
      done
    }: {
      data: Customer
      done: (success?: boolean) => void
    }
  ): void
  (
    e: 'openBookings',
    {
      ids,
      done
    }: {
      ids: number[]
      done?: (success?: boolean) => void
    }
  ): void
  (
    e: 'openPets',
    {
      ids,
      done
    }: {
      ids: number[]
      done?: (success?: boolean) => void
    }
  ): void
}>()

const { modelValue } = toRefs(props)
const update = (customer: Customer) => {
  function done() {
    //
  }
  emit('update', { data: customer, done })
}

const lang = useLang()

/** The record as labels and values, so the template stays one loop rather than ten blocks. */
const fields = computed(() =>
  [
    {
      label: lang.value.customer.fields.gender,
      value: lang.value.pet.genders[props.modelValue.gender]
    },
    {
      label: lang.value.customer.fields.firstName,
      value: props.modelValue.firstName
    },
    {
      label: lang.value.customer.fields.lastName,
      value: props.modelValue.lastName
    },
    {
      label: lang.value.customer.fields.address,
      value: props.modelValue.address
    },
    {
      label: lang.value.customer.fields.postalCode,
      value: props.modelValue.postalCode
    },
    { label: lang.value.customer.fields.city, value: props.modelValue.city },
    {
      label: lang.value.customer.fields.telephoneNumber,
      value: props.modelValue.telephoneNumber
    },
    {
      label: lang.value.customer.fields.veterinarian,
      value: props.modelValue.veterinarian
    },
    {
      label: lang.value.account.fields.email,
      value: props.modelValue.account?.email
    }
  ].filter(
    (field) =>
      field.value !== null && field.value !== undefined && field.value !== ''
  )
)
</script>
