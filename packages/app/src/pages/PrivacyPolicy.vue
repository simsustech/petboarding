<template>
  <!-- A document, not a text dump: the head band names it, then the fetched markdown below it in a
       measure a person can read (68ch — the 15px body voice puts that at roughly 65 characters a
       line) with headings that speak above the paragraphs. The seed's own `# Privacy policy` line is
       dropped: the page header already carries that title, and rendering both would be two h1s. The
       Dutch half is a section of its own, so its heading is the page's h2 and its text sits below it. -->
  <!-- A `<div>`, not a `<q-page>`: these documents are reached through `/print/*`, whose layout is
       deliberately shell-less — a `q-page` there throws "QPage needs to be a deep child of QLayout"
       and the page renders nothing at all. -->
  <div>
    <page-header
      :title="lang.privacyPolicy"
      class="px-6 pt-5 pb-3 border-b border-[var(--q-outline-variant)]"
    />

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
import { usePublicGetPrivacyPolicyQuery } from 'src/queries/public'

const lang = useLang()

const {
  privacyPolicy,
  refetch: execute,
  isLoading,
  error
} = usePublicGetPrivacyPolicyQuery()

const errorMessage = computed(
  () => (error.value as Error | null)?.message ?? undefined
)

const body = computed(() => {
  const source = (privacyPolicy.value ?? '').replace(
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

onMounted(async () => {
  await execute()
})
</script>
