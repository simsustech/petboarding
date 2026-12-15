<template>
  <q-item>
    <q-item-section>
      <q-item-label>
        {{ `${modelValue.firstName} ${modelValue.lastName}` }}
      </q-item-label>
      <q-item-label class="text-[12px] text-[var(--q-on-surface-variant)]">
        {{ modelValue.telephoneNumber }}
      </q-item-label>
    </q-item-section>
    <q-item-section side>
      <q-btn
        flat
        dense
        :icon="icons?.edit ?? 'i-mdi-pencil'"
        :aria-label="lang.listPages.editContactPerson"
        :data-testid="`edit-contact-person-${modelValue.id}`"
        @click="emit('update', { data: modelValue })"
      />
      <q-btn
        flat
        dense
        :icon="icons?.delete ?? 'i-mdi-delete-outline'"
        :aria-label="lang.listPages.deleteContactPerson"
        :data-testid="`delete-contact-person-${modelValue.id}`"
        @click="emit('delete', { data: modelValue })"
      />
    </q-item-section>
  </q-item>
</template>

<script setup lang="ts">
import { useLang } from '../../lang/index.js'
import type { ContactPerson } from '@petboarding/api/zod'

export interface Props {
  modelValue: ContactPerson
  icons?: { edit?: string; delete?: string }
}

const props = defineProps<Props>()
const lang = useLang()
const emit = defineEmits<{
  (e: 'update', payload: { data: ContactPerson }): void
  (e: 'delete', payload: { data: ContactPerson }): void
}>()
</script>
