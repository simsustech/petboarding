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
    <div
      class="row items-center q-gutter-x-md"
      :class="{ 'no-wrap': $q.screen.gt.xs }"
    >
      <h1
        class="page-header__title q-my-none ellipsis"
        :class="$q.screen.gt.xs ? 'col' : 'col-12'"
      >
        {{ title }}
      </h1>
      <div
        v-if="$slots.actions"
        class="col-auto row no-wrap items-center q-gutter-x-sm"
        :class="{ 'justify-between': !$q.screen.gt.xs }"
      >
        <slot name="actions" />
      </div>
    </div>

    <div v-if="context" class="page-header__context q-mt-xs">
      {{ context }}
    </div>

    <div
      v-if="$slots.filters"
      class="row items-center no-wrap q-mt-md q-gutter-x-sm"
    >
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
