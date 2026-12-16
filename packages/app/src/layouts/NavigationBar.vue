<template>
  <nav class="phone-bar flex flex-row flex-nowrap items-stretch h-full w-full">
    <q-btn
      v-for="destination in slots"
      :key="destination.to"
      :to="destination.to"
      flat
      no-caps
      class="phone-bar__item flex-[1_1_0] min-w-0 min-h-[44px]! h-full px-[2px]!"
      :class="
        route.path.startsWith(destination.to) ? 'text-primary' : undefined
      "
      :aria-label="labelOf(destination)"
    >
      <div
        class="phone-bar__content flex flex-col items-center justify-center w-full h-full"
      >
        <q-icon :name="destination.icon" size="20px" />
        <span
          class="phone-bar__label block w-full max-w-full overflow-hidden whitespace-nowrap text-ellipsis text-center text-[11px] leading-[1.1]"
        >
          {{ barLabel(destination) }}
        </span>
      </div>
    </q-btn>
    <q-btn
      v-if="more"
      flat
      no-caps
      class="phone-bar__item flex-[1_1_0] min-w-0 min-h-[44px]! h-full px-[2px]!"
      :aria-label="lang.navigation.more"
    >
      <div
        class="phone-bar__content flex flex-col items-center justify-center w-full h-full"
      >
        <q-icon name="i-mdi-dots-horizontal" size="20px" />
        <span
          class="phone-bar__label block w-full max-w-full overflow-hidden whitespace-nowrap text-ellipsis text-center text-[11px] leading-[1.1]"
        >
          {{ lang.navigation.more }}
        </span>
      </div>
      <q-menu anchor="top end" self="bottom end">
        <q-list style="min-width: 220px">
          <q-item
            v-for="destination in rest"
            :key="destination.to"
            clickable
            :to="destination.to"
          >
            <q-item-section avatar>
              <q-icon :name="destination.icon" />
            </q-item-section>
            <q-item-section>{{ labelOf(destination) }}</q-item-section>
          </q-item>
          <template v-if="otherRoles.length">
            <q-separator />
            <q-item-label header class="text-overline">
              {{ lang.navigation.allDestinations }}
            </q-item-label>
            <q-item
              v-for="destination in otherRoles"
              :key="`other-${destination.to}`"
              clickable
              :to="destination.to"
            >
              <q-item-section avatar>
                <q-icon :name="destination.icon" />
              </q-item-section>
              <q-item-section>{{ labelOf(destination) }}</q-item-section>
            </q-item>
          </template>
        </q-list>
      </q-menu>
    </q-btn>
  </nav>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useLang } from '../lang/index.js'
import {
  barLabelKey,
  labelFor,
  phoneBar,
  roleDestinations,
  type Destination
} from '../navigation/destinations.js'

interface Props {
  role?: string
  /** Every role the account holds: the others' destinations stay reachable from More, so a role
   *  switch is never the only path to a page. */
  accountRoles?: string[]
}

const props = defineProps<Props>()
const lang = useLang()
const route = useRoute()

const labelOf = (destination: Destination) =>
  labelFor(
    lang.value as unknown as Record<string, unknown>,
    destination.labelKey
  )

const barLabel = (destination: Destination) =>
  labelFor(
    lang.value as unknown as Record<string, unknown>,
    barLabelKey(destination)
  )

const bar = computed(() => phoneBar(props.role))
const slots = computed(() => bar.value.destinations)
const rest = computed(() =>
  roleDestinations(props.role).slice(slots.value.length)
)

/** Destinations the account can open but the active role's rail does not show. */
const otherRoles = computed(() => {
  const active = roleDestinations(props.role).map((d) => d.to)
  const seen = new Set(active)
  const extra: Destination[] = []
  for (const role of props.accountRoles ?? []) {
    for (const destination of roleDestinations(role)) {
      if (seen.has(destination.to)) continue
      seen.add(destination.to)
      extra.push(destination)
    }
  }
  return extra
})
const more = computed(
  () => bar.value.more || rest.value.length > 0 || otherRoles.value.length > 0
)
</script>
