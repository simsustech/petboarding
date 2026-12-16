<template>
  <div class="page-state">
    <!-- skeleton uses the loaded geometry so the swap does not shift the page -->
    <div
      v-if="state === 'loading' && showSkeleton"
      class="page-state__skeleton"
      aria-busy="true"
    >
      <q-skeleton
        v-for="row in rows"
        :key="row"
        type="rect"
        :height="`${lineHeight}px`"
        class="q-mb-sm page-state__row"
      />
    </div>

    <div v-else-if="state === 'error'" class="page-state__message">
      <div
        class="page-state__title [font:var(--q-title-medium,500_15px/1.3_inherit)]"
      >
        {{ lang.pageState.errorTitle }}
      </div>
      <div
        class="page-state__body q-mt-xs [font:var(--q-body-small,400_12px/1.45_inherit)] text-[var(--q-on-surface-variant,currentColor)]"
      >
        {{ error ?? lang.serverError }}
      </div>
      <q-btn
        color="primary"
        no-caps
        outline
        class="q-mt-md min-h-44px"
        :label="lang.pageState.retry"
        @click="emit('retry')"
      />
    </div>

    <div v-else-if="state === 'empty-first'" class="page-state__message">
      <q-icon
        name="i-mdi-plus-circle-outline"
        size="48px"
        class="page-state__icon text-[var(--q-on-surface-variant,currentColor)] opacity-[0.55]"
      />
      <div
        class="page-state__title q-mt-sm [font:var(--q-title-medium,500_15px/1.3_inherit)]"
      >
        {{ lang.pageState.emptyFirstTitle }}
      </div>
      <div
        class="page-state__body [font:var(--q-body-small,400_12px/1.45_inherit)] text-[var(--q-on-surface-variant,currentColor)]"
      >
        {{ lang.pageState.emptyFirstBody }}
      </div>
      <q-btn
        v-if="createLabel"
        color="primary"
        no-caps
        unelevated
        class="q-mt-md min-h-44px"
        :label="createLabel"
        @click="emit('create')"
      />
    </div>

    <div v-else-if="state === 'empty'" class="page-state__message">
      <q-icon
        name="i-mdi-filter-off-outline"
        size="48px"
        class="page-state__icon text-[var(--q-on-surface-variant,currentColor)] opacity-[0.55]"
      />
      <div
        class="page-state__title q-mt-sm [font:var(--q-title-medium,500_15px/1.3_inherit)]"
      >
        {{ lang.pageState.emptyTitle }}
      </div>
      <div
        class="page-state__body [font:var(--q-body-small,400_12px/1.45_inherit)] text-[var(--q-on-surface-variant,currentColor)]"
      >
        {{ lang.pageState.emptyBody }}
      </div>
      <q-btn
        color="primary"
        no-caps
        outline
        class="q-mt-md min-h-44px"
        :label="lang.pageState.clearFilters"
        @click="emit('clear-filters')"
      />
    </div>

    <slot v-else />
  </div>
</template>

<script setup lang="ts">
/**
 * Loading is held back 150ms so a fast response never flashes a skeleton, and
 * once shown it stays 300ms so the swap does not read as a flicker.
 */
import { onBeforeUnmount, ref, watch } from 'vue'
import { useLang } from '../../lang/index.js'

export type PageStateKind =
  | 'loading'
  | 'error'
  | 'empty-first'
  | 'empty'
  | 'ready'

interface Props {
  state: PageStateKind
  error?: string
  createLabel?: string
  rows?: number
  // The loaded geometry, so a table and a one-line list do not share one 44px box.
  lineHeight?: number
}

const props = withDefaults(defineProps<Props>(), {
  rows: 4,
  lineHeight: 44
})
const emit = defineEmits<{ retry: []; create: []; 'clear-filters': [] }>()

const lang = useLang()

const SHOW_AFTER_MS = 150
const HOLD_MS = 300

const showSkeleton = ref(false)
let showTimer: ReturnType<typeof setTimeout> | undefined
let holdTimer: ReturnType<typeof setTimeout> | undefined

watch(
  () => props.state,
  (state) => {
    clearTimeout(showTimer)
    clearTimeout(holdTimer)
    if (state === 'loading') {
      showTimer = setTimeout(() => (showSkeleton.value = true), SHOW_AFTER_MS)
      return
    }
    if (showSkeleton.value)
      holdTimer = setTimeout(() => (showSkeleton.value = false), HOLD_MS)
    else showSkeleton.value = false
  },
  { immediate: true }
)

onBeforeUnmount(() => {
  clearTimeout(showTimer)
  clearTimeout(holdTimer)
})
</script>
