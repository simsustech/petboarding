<template>
  <!-- The page's four notices are rows of one column, not four floating banners: each is a bordered
       line with its own icon, and the text keeps a readable measure instead of running the width of
       a 1440 screen. The terms line stays a real link — it is the only one that goes anywhere. -->
  <q-page class="q-page--flush">
    <page-header
      :title="lang.information.title"
      class="px-6 pt-5 pb-3 border-b border-[var(--q-outline-variant)]"
    />

    <div class="px-6 pt-4 pb-6">
      <div class="flex max-w-[72ch] flex-col gap-3">
        <div
          v-for="notice in notices"
          :key="notice.key"
          class="flex items-start gap-3 px-4 py-3 border border-solid border-[var(--q-outline-variant)] rounded-[3px]"
        >
          <q-icon
            :name="notice.icon"
            :color="notice.color"
            size="20px"
            class="shrink-0"
          />
          <a
            v-if="notice.href"
            class="q-link notice__text"
            :href="notice.href"
            target="_blank"
            >{{ notice.text }}</a
          >
          <span v-else class="notice__text">{{ notice.text }}</span>
        </div>
      </div>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import PageHeader from '../components/shell/PageHeader.vue'
import { useLang } from '../lang/index.js'

const lang = useLang()

/** The notices read in one voice, so they are one list; only the tone of the icon differs. */
const notices = computed(() => [
  {
    key: 'termsAndConditions',
    icon: 'i-mdi-warning',
    color: 'warning',
    text: lang.value.information.messages.termsAndConditions,
    href: '/print/termsandconditions'
  },
  {
    key: 'petHealth',
    icon: 'i-mdi-warning',
    color: 'warning',
    text: lang.value.information.messages.petHealth
  },
  {
    key: 'openingTimes',
    icon: 'i-mdi-info',
    color: 'info',
    text: lang.value.information.messages.openingTimes
  },
  {
    key: 'vaccinations',
    icon: 'i-mdi-exclamation',
    color: 'red',
    text: lang.value.information.messages.vaccinations
  }
])
</script>

<style scoped>
/* Raster's body voice, stated once for every row. */
.notice__text {
  font: var(--q-body-large);
  color: var(--q-on-surface);
  min-width: 0;
}
</style>
