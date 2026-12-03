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
  <q-list padding class="column items-center">
    <q-item
      v-for="destination in list"
      :key="destination.to"
      clickable
      :to="destination.to"
      class="rounded-borders items-center justify-center"
      :class="
        route.path.startsWith(destination.to) ? 'text-primary' : undefined
      "
      :aria-label="labelOf(destination)"
    >
      <q-item-section avatar>
        <q-icon :name="destination.icon" />
      </q-item-section>
    </q-item>
  </q-list>
</template>
