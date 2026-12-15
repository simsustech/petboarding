<template>
  <!-- The right column: what the person is being asked to decide, always present on a desktop.
       It is not a second list of the page's rows and it is not a dashboard; a route that has
       nothing to ask leaves it saying so, which is a fact worth reading rather than an empty box.
       No classes of its own: the drawer is `q-drawer--right`, and Raster styles that. -->
  <div class="column full-height">
    <!-- The frame may render the column's own header (the kit's layout does), in which case this
         component supplies the body alone: a title printed twice is a title nobody reads. -->
    <q-item-label
      v-if="!headless"
      header
      tag="div"
      class="q-px-md q-pt-sm q-pb-xs"
    >
      {{ title }}
    </q-item-label>
    <slot v-if="ownBody" />
    <q-list v-if="!ownBody && items.length > 0" separator>
      <q-item v-for="item in items" :key="item.to" clickable :to="item.to">
        <q-item-section>
          <q-item-label>{{ item.label }}</q-item-label>
        </q-item-section>
        <q-item-section v-if="item.count !== undefined" side>
          <q-item-label
            class="text-[12px] text-[var(--q-on-surface-variant)]"
            >{{ item.count }}</q-item-label
          >
        </q-item-section>
      </q-item>
    </q-list>
    <div v-else-if="!ownBody" class="q-px-md q-py-md">
      <q-item-label class="text-[12px] text-[var(--q-on-surface-variant)]">{{
        empty
      }}</q-item-label>
    </div>
  </div>
</template>

<script setup lang="ts">
export interface ContextItem {
  to: string
  label: string
  count?: number
}

defineProps<{
  title: string
  empty: string
  items: ContextItem[]
  /** The slot renders the whole body, so no list and no empty line of the column's own. */
  ownBody?: boolean
  /** The caller already renders the column's header (the frame does), so this prints only body. */
  headless?: boolean
}>()
</script>
