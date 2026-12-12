<template>
  <q-styled-card>
    <template #title>
      <div class="flex items-center justify-between gap-3 min-w-0">
        <span class="min-w-0 truncate text-[15px] font-500">
          {{ modelValue.firstName }} {{ modelValue.lastName }}
        </span>
        <q-btn
          outline
          rounded
          icon="i-mdi-edit"
          data-testid="edit-button"
          :aria-label="lang.update"
          @click="update"
        >
          <q-tooltip>
            {{ lang.update }}
          </q-tooltip>
        </q-btn>
      </div>
    </template>
    <div class="px-3 py-2">
      <field-list :fields="fields" wrap />
    </div>
  </q-styled-card>
</template>

<script lang="ts">
export default {
  name: 'ContactPersonCard'
}
</script>
<script setup lang="ts">
import { ref, toRefs, computed } from 'vue'
import { QStyledCard } from '@simsustech/quasar-components'
import type { ContactPerson } from '@petboarding/api/zod'
import FieldList from 'src/components/shell/FieldList.vue'
import { useLang } from '../../lang/index.js'

export interface Props {
  modelValue: ContactPerson
}
const props = defineProps<Props>()

const emit = defineEmits<{
  (
    e: 'update',
    {
      data,
      done
    }: {
      data: ContactPerson
      done: (success?: boolean) => void
    }
  ): void
}>()

const lang = useLang()

const loading = ref(false)

const { modelValue } = toRefs(props)

// The card opens with who this person is, so the name is the title and the record reads as
// labels beside values — the same grammar the customer and pet cards use.
const fields = computed(() => [
  {
    label: lang.value.contactPerson.fields.firstName,
    value: props.modelValue.firstName
  },
  {
    label: lang.value.contactPerson.fields.lastName,
    value: props.modelValue.lastName
  },
  {
    label: lang.value.contactPerson.fields.telephoneNumber,
    value: props.modelValue.telephoneNumber
  }
])

const update = () => {
  loading.value = true
  const done = () => (loading.value = false)
  emit('update', { data: modelValue.value, done })
}
</script>
