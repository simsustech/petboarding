<template>
  <!--
    A band: the box a page's section sits in. It exists because the same grammar was being written
    out by hand on every converted page and drifting each time — a tinted, ruled header row carrying
    the title, an optional count, and whatever controls the section owns; then the rows, unbordered.

    `border-solid` is not decoration: Quasar ships no preflight, so a border width with no style
    draws nothing at all (measured on the day overview).
  -->
  <section class="px-6 pt-4">
    <div
      class="border border-solid border-[var(--q-outline-variant)] rounded-[3px] overflow-hidden"
    >
      <div
        class="flex items-center gap-2 px-3 min-h-[34px] bg-[var(--q-surface-container-low)] border-b border-[var(--q-outline-variant)]"
      >
        <h2 class="min-w-0 truncate">{{ title }}</h2>
        <span
          v-if="count !== undefined"
          class="font-mono text-[10.5px] text-[var(--q-on-surface-variant)]"
          >{{ count }}</span
        >
        <div
          v-if="$slots.actions"
          class="ml-auto flex items-center gap-2 no-wrap"
        >
          <slot name="actions" />
        </div>
      </div>
      <slot />
    </div>
  </section>
</template>

<script lang="ts">
export default {
  name: 'SectionBand'
}
</script>

<script setup lang="ts">
export interface Props {
  title: string
  /** Shown as a mono count beside the title; omitted when the number is not the point. */
  count?: number
}

defineProps<Props>()
</script>
