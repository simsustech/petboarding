<template>
  <!-- A document, not a text dump: the head band names it, then the fetched markdown below it in a
       measure a person can read (68ch — the 15px body voice puts that at roughly 65 characters a
       line) with headings that speak above the paragraphs. The seed's own `# Terms and conditions`
       line is dropped: the page header already carries that title, and rendering both would be two
       h1s. The Dutch half is a section of its own, so its heading is the page's h2 and its clauses
       sit below it. -->
  <!-- A `<div>`, not a `<q-page>`: these documents are reached through `/print/*`, whose layout is
       deliberately shell-less — a `q-page` there throws "QPage needs to be a deep child of QLayout"
       and the page renders nothing at all. -->
  <div>
    <page-header
      :title="lang.termsAndConditions"
      class="px-6 pt-5 pb-3 border-b border-[var(--q-outline-variant)]"
    >
      <!-- The document a person agrees to is also a document they keep: the fetched markdown is the
           file, so what is offered is exactly what is on screen. -->
      <template #actions>
        <q-btn
          v-if="body"
          outline
          no-caps
          icon="i-mdi-download"
          data-testid="download-terms"
          :label="lang.document.download"
          @click="download"
        />
      </template>
    </page-header>

    <!-- A document that failed to load is not an empty document: say so and offer the fetch again. -->
    <page-state
      v-if="error"
      state="error"
      :error="errorMessage"
      @retry="execute"
    />
    <page-state
      v-else-if="isLoading"
      state="loading"
      :rows="8"
      :line-height="20"
    />

    <div v-else class="px-6 pt-4 pb-8">
      <article class="public-doc max-w-[68ch]">
        <q-markdown :src="body" />
      </article>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { QMarkdown } from '@quasar/quasar-ui-qmarkdown'
import PageHeader from '../components/shell/PageHeader.vue'
import PageState from '../components/States/PageState.vue'
import { useLang } from '../lang/index.js'
import { usePublicGetTermsAndConditionsQuery } from 'src/queries/public'

const lang = useLang()

const {
  termsAndConditions,
  refetch: execute,
  isLoading,
  error
} = usePublicGetTermsAndConditionsQuery()

const errorMessage = computed(
  () => (error.value as Error | null)?.message ?? undefined
)

const body = computed(() => {
  const source = (termsAndConditions.value ?? '').replace(
    /^#\s+.+\n(?:[ \t]*\n)?/,
    ''
  )
  let inSection = false
  return source
    .split('\n')
    .map((line) => {
      const marker = /^(#{1,6})\s/.exec(line)?.[1]
      if (!marker) return line
      if (marker.length === 1) inSection = true
      // Under the page header a document's own level-2 clause already reads as a section; a
      // language's title is a section of its own, so everything below it moves one level down.
      return marker.length === 2 && !inSection ? line : `#${line}`
    })
    .join('\n')
})

/**
 * The file is the page's own text — no PDF pipeline that could reformat a clause, and no second
 * request. A blob URL is revoked after the click so the document is not held in memory.
 */
const download = () => {
  const url = URL.createObjectURL(
    new Blob([body.value], { type: 'text/markdown;charset=utf-8' })
  )
  const link = document.createElement('a')
  link.href = url
  link.download = 'terms-and-conditions.md'
  link.click()
  URL.revokeObjectURL(url)
}

onMounted(async () => {
  await execute()
})
</script>

<style scoped>
/* The fetched markdown is the page's body voice, and its headings are the hierarchy above it. The
   plugin ships its own sizes with !important, so a rule here has to be specific and important too. */
.public-doc :deep(.q-markdown--paragraph),
.public-doc :deep(.q-markdown--list),
.public-doc :deep(li),
.public-doc :deep(p) {
  font: var(--q-body-large);
  color: var(--q-on-surface);
}

.public-doc :deep(p) {
  margin: 0 0 0.85rem;
}

.public-doc :deep(h2) {
  margin: 1.75rem 0 0.5rem;
  font: var(--q-title-large) !important;
  color: var(--q-on-surface);
}

.public-doc :deep(h3) {
  margin: 1.25rem 0 0.35rem;
  font: var(--q-title-medium) !important;
  color: var(--q-on-surface);
}

.public-doc :deep(h4) {
  margin: 1rem 0 0.25rem;
  font: var(--q-title-small) !important;
  color: var(--q-on-surface);
}

.public-doc :deep(ul),
.public-doc :deep(ol) {
  margin: 0 0 0.85rem;
  padding-left: 1.25rem;
}

.public-doc :deep(a) {
  color: var(--q-primary);
}
</style>
