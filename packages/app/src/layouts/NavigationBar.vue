<template>
  <nav class="phone-bar">
    <q-btn
      v-for="destination in slots"
      :key="destination.to"
      :to="destination.to"
      flat
      no-caps
      class="phone-bar__item"
      :class="
        route.path.startsWith(destination.to) ? 'text-primary' : undefined
      "
      :aria-label="labelOf(destination)"
    >
      <div class="phone-bar__content">
        <q-icon :name="destination.icon" size="20px" />
        <span class="phone-bar__label">
          {{ barLabel(destination) }}
        </span>
      </div>
    </q-btn>
    <q-btn
      v-if="more"
      flat
      no-caps
      class="phone-bar__item"
      :aria-label="lang.navigation.more"
    >
      <div class="phone-bar__content">
        <q-icon name="i-mdi-dots-horizontal" size="20px" />
        <span class="phone-bar__label">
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

<style>
/*
 * Three labels plus More in 375px: q-route-tab's own padding and 2px indicator
 * were what overflowed. flex:1 1 0 with min-width:0 lets every slot shrink
 * equally and the ellipsis absorbs a long Dutch label.
 */
.phone-bar {
  display: flex;
  flex-direction: row;
  flex-wrap: nowrap;
  align-items: stretch;
  height: 100%;
  width: 100%;
}
.phone-bar__item {
  flex: 1 1 0;
  min-width: 0;
  min-height: 44px;
  height: 100%;
  padding: 0 2px;
}
.phone-bar__content {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
}
.phone-bar__label {
  display: block;
  width: 100%;
  max-width: 100%;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  text-align: center;
  font-size: 11px;
  line-height: 1.1;
}
</style>
