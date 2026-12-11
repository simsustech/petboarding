<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useLang } from '../lang/index.js'
import {
  HOME,
  labelFor,
  roleDestinations,
  type Destination
} from '../navigation/destinations.js'

interface Props {
  role?: string
  mini?: boolean
}

const props = withDefaults(defineProps<Props>(), { mini: true })
const lang = useLang()
const route = useRoute()

const labelOf = (destination: Destination) =>
  labelFor(
    lang.value as unknown as Record<string, unknown>,
    destination.labelKey
  )

const list = computed(() => {
  const destinations = roleDestinations(props.role)
  return destinations.length > 0 ? destinations : [HOME]
})
</script>

<template>
  <!--
    The collapsed rail: icons only, no labels in the box. The destination's name is still reachable
    — `aria-label` for assistive technology and a tooltip for a pointer or a focused row — because an
    icon-only destination that says nothing is a rail of guesses. The row is as wide as the 64px
    mini drawer, so the avatar column's own 56px minimum is dropped; otherwise the item's content
    is wider than the rail and clips.
  -->
  <q-list class="navigation-rail">
    <q-item
      v-for="destination in list"
      :key="destination.to"
      clickable
      :to="destination.to"
      class="navigation-rail__item items-center justify-center"
      :class="
        route.path.startsWith(destination.to) ? 'text-primary' : undefined
      "
      :aria-label="labelOf(destination)"
    >
      <q-item-section avatar class="navigation-rail__avatar">
        <q-icon :name="destination.icon" size="20px" />
      </q-item-section>
      <q-tooltip anchor="center right" self="center left" :offset="[8, 0]">
        {{ labelOf(destination) }}
      </q-tooltip>
    </q-item>
  </q-list>
</template>

<style scoped>
.navigation-rail {
  padding: 4px 0;
}
.navigation-rail__item {
  min-height: 40px;
  padding: 0 8px;
  border-radius: var(--q-radius-sm, 3px);
}
.navigation-rail__item :deep(.q-item__section--avatar) {
  min-width: 0;
  width: 100%;
  justify-content: center;
  color: inherit;
}
</style>
