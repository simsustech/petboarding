<template>
  <div class="page-header q-px-md q-pt-md">
    <div v-if="back" class="q-mb-xs">
      <q-btn
        flat
        dense
        no-caps
        color="primary"
        icon="i-mdi-chevron-left"
        :label="back.label"
        :to="back.to"
      />
    </div>
    <div v-else-if="breadcrumb" class="q-mb-xs page-header__crumb">
      <q-breadcrumbs active-color="primary">
        <q-breadcrumbs-el
          v-for="crumb in breadcrumb"
          :key="crumb.to"
          :label="crumb.label"
          :to="crumb.to"
        />
      </q-breadcrumbs>
    </div>

    <!-- One row while there is room for one: below 600px the actions are wider than what is left of
         the title, so the title takes the line and the actions follow it (measured 390: "Frid…").
         Wrapping rather than truncating, because a day's date is the page's identity. -->
    <div class="row flex-wrap items-center gap-3">
      <h1
        class="page-header__title q-my-none ellipsis min-w-0"
        :class="$q.screen.gt.xs ? 'col' : 'col-12'"
      >
        {{ title }}
      </h1>
      <!-- The actions wrap instead of overflowing their box: a page with a date field, two date
           controls and a print control needs ~350px, and a header row that forces them onto one
           line squeezes the row past its right edge (measured `scrollWidth 348 > clientWidth 339`
           at 1440). `row` wraps by default, so dropping `no-wrap` is the whole rule; the actions
           container also gives up its intrinsic width (`min-w-0`) so the wrap can happen. -->
      <div
        v-if="$slots.actions"
        class="col row flex-wrap items-center gap-2 min-w-0 justify-end"
        :class="{ 'justify-start': !$q.screen.gt.xs }"
      >
        <slot name="actions" />
      </div>
    </div>

    <div v-if="context" class="page-header__context q-mt-xs">
      {{ context }}
    </div>

    <div v-if="$slots.filters" class="row items-center no-wrap q-mt-md gap-2">
      <slot name="filters" />
    </div>
  </div>
</template>

<script setup lang="ts">
export interface Crumb {
  label: string
  to: string
}

interface Props {
  title: string
  context?: string
  back?: Crumb
  breadcrumb?: Crumb[]
}

defineProps<Props>()
</script>

<style>
.page-header__title {
  min-width: 0;
}
</style>
