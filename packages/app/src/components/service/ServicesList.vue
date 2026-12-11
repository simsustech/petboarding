<template>
  <q-list>
    <q-item-label header>{{ lang.service.title }}</q-item-label>
    <q-item v-for="service in modelValue" :key="service.id">
      <q-item-section>
        <q-item-label
          class="text-[12px] font-500 uppercase tracking-[2px] text-[var(--q-on-surface-variant)]"
        >
          {{ service.name }}
        </q-item-label>
        <q-item-label>
          {{ service.description }}
        </q-item-label>
        <q-item-label class="text-[12px] text-[var(--q-on-surface-variant)]">
          <price
            :model-value="service.listPrice"
            :currency="configuration.CURRENCY"
          />
        </q-item-label>
      </q-item-section>
      <q-item-section side>
        <q-btn
          v-if="showEditButton || showDeleteButton"
          icon="i-mdi-more-vert"
          flat
          :aria-label="`${lang.moreOptions} — ${service.name}`"
        >
          <q-menu>
            <q-list>
              <q-item
                v-if="showEditButton"
                v-close-popup
                clickable
                data-testid="edit-button"
                @click="emit('update', { data: service })"
              >
                <q-item-section>
                  <q-item-label>
                    {{ lang.update }}
                  </q-item-label>
                </q-item-section>
              </q-item>
              <q-item
                v-if="showDeleteButton"
                v-close-popup
                clickable
                data-testid="delete-button"
                @click="emit('delete', { data: service })"
              >
                <q-item-section>
                  <q-item-label class="text-red">
                    {{ lang.delete }}
                  </q-item-label>
                </q-item-section>
              </q-item>
            </q-list>
          </q-menu>
        </q-btn>
      </q-item-section>
    </q-item>
  </q-list>
</template>

<script lang="ts">
export default {
  name: 'ServicesList'
}
</script>

<script setup lang="ts">
import { ref } from 'vue'
import Price from '../Price.vue'
import { useConfiguration } from '../../configuration.js'

import { useLang } from '../../lang/index.js'
import type { Service } from '@petboarding/api/zod'

export interface Props {
  modelValue: Service[]
  showEditButton?: boolean
  showDeleteButton?: boolean
}
defineProps<Props>()

const emit = defineEmits<{
  (
    e: 'update',
    {
      data,
      done
    }: {
      data: Service
      done?: (success?: boolean) => void
    }
  ): void
  (
    e: 'delete',
    {
      data,
      done
    }: {
      data: Service
      done?: (success?: boolean) => void
    }
  ): void
}>()

const lang = useLang()

const configuration = useConfiguration()

const variables = ref({
  // header: lang.value.some.nested.prop
})
const functions = ref({
  // submit
})
defineExpose({
  variables,
  functions
})
</script>
