<template>
  <!-- Rendered inside the app shell (no `fullscreen`), so it takes the frame every other public
       route takes: a head band that names what happened, then one centred statement under it. The
       numeral is decoration — the h1 above it carries the message a screen reader reads — and it
       stays a primary accent on the surface rather than a `bg-primary` slab, because the primary is
       a light teal in dark mode and white-on-primary measured 1.71:1 there (audit: contrast-probe
       2026-10-06). The flat CTA pairs primary with its on-primary through the theme, so it flips on
       its own. -->
  <q-page class="q-page--flush">
    <page-header
      :title="lang[404]"
      class="px-6 pt-5 pb-3 border-b border-[var(--q-outline-variant)]"
    />

    <div class="flex flex-col items-center px-6 py-12 text-center">
      <div
        aria-hidden="true"
        class="text-primary"
        style="font-size: clamp(5rem, 16vmin, 12rem); line-height: 1"
      >
        404
      </div>

      <q-btn
        class="mt-8"
        color="primary"
        flat
        to="/"
        :label="lang.goHome"
        no-caps
      />
    </div>
  </q-page>
</template>

<script setup lang="ts">
import PageHeader from '../components/shell/PageHeader.vue'
import { useLang } from '../lang/index.js'

const lang = useLang()
</script>
