<template>
  <!--
    The frame every configuration screen shares. The eight CRUD pages under `pages/admin/configuration`
    were hand-copied approximations of one skeleton — a padding `q-page`, a search button that
    searches nothing, a list, a pager, two dialogs — and each copy drifted a little (a dead toolbar,
    a `@create` listener on an element that emits no events, a bus key without its prefix). The
    frame is stated once here, in Raster's grammar: the page owns its head band, the rows sit in one
    ruled band with their count, and the pager is that band's own footer.

    What stays with the page: the entity list, its dialogs and its forms. What the frame owns:
    the h1, the create affordance, the loading/error state, the band, the pager.
  -->
  <q-page class="q-page--flush">
    <page-header :title="title" :context="context">
      <template v-if="createLabel" #actions>
        <q-btn
          color="primary"
          no-caps
          unelevated
          class="min-h-44px"
          icon="i-mdi-plus"
          :label="createLabel"
          data-testid="create"
          @click="emit('create')"
        />
      </template>
    </page-header>

    <page-state
      v-if="error"
      state="error"
      :error="error"
      @retry="emit('retry')"
    />
    <page-state
      v-else-if="loading"
      state="loading"
      :rows="rows"
      :line-height="36"
    />

    <section-band v-else :title="title" :count="count">
      <slot />
      <div
        v-if="total > rowsPerPage"
        class="flex items-center justify-center px-3 py-3 border-t border-solid border-[var(--q-outline-variant)]"
      >
        <q-pagination
          :model-value="page"
          :max="Math.ceil(total / rowsPerPage)"
          :max-pages="5"
          direction-links
          @update:model-value="(value) => emit('update:page', value)"
        />
      </div>
    </section-band>
  </q-page>
</template>

<script lang="ts">
export default {
  name: 'ResourceScreen'
}
</script>

<script setup lang="ts">
import PageHeader from './PageHeader.vue'
import SectionBand from './SectionBand.vue'
import PageState from '../States/PageState.vue'
import { watch } from 'vue'
import { announce } from '../../announce.js'
import { useLang } from '../../lang/index.js'

export interface Props {
  /** The page's h1 — the entity's plural name, from the page's own i18n namespace. */
  title: string
  context?: string
  /** Row count for the band head; omitted while the list is not the point. */
  count?: number
  page: number
  rowsPerPage: number
  total: number
  loading?: boolean
  error?: string
  /** Omitted on a page that creates through the FAB slot instead of the head band. */
  createLabel?: string
  rows?: number
}

const props = withDefaults(defineProps<Props>(), { rows: 5 })

const lang = useLang()

const emit = defineEmits<{
  create: []
  retry: []
  'update:page': [page: number]
}>()

// The list's own count is a result: say it when it changes, not only when it loads.
watch(
  () => [props.loading, props.count] as const,
  ([loading, count], [, previousCount]) => {
    if (loading || typeof count !== 'number' || count === previousCount) return
    announce(lang.value.announce.results(count))
  }
)
</script>
