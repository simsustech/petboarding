<template>
  <!--
    The integrations this deployment talks to. It was a padded page of one bare list item whose
    right-hand side was an icon, a login form or a sentence depending on three conditions — so a
    request still in flight rendered as "Connected", and a failed health check rendered as a red
    cross with nothing said about it. Here the row states the connection in a word and offers the
    one control that changes it.
  -->
  <q-page class="q-page--flush">
    <page-header
      :title="lang.integrations.title"
      :context="lang.configuration.title"
    />

    <page-state
      v-if="failed"
      state="error"
      :error="errorMessage"
      @retry="refetchSlimfactHealthCheck"
    />
    <page-state v-else-if="isLoading" state="loading" :rows="1" />

    <section-band
      v-else
      :title="lang.integrations.title"
      :count="integrations.length"
    >
      <q-list separator>
        <q-item v-for="integration in integrations" :key="integration.name">
          <q-item-section avatar>
            <q-icon :name="integration.icon" />
          </q-item-section>
          <q-item-section>
            <q-item-label>{{ integration.name }}</q-item-label>
            <q-item-label
              class="text-[12.5px] text-[var(--q-on-surface-variant)]"
            >
              {{ integration.state }}
            </q-item-label>
          </q-item-section>
          <q-item-section side>
            <q-form
              v-if="integration.needsLink"
              id="slimFactForm"
              action="/federated/slimfact"
              method="post"
            >
              <login-button type="submit" class="col">
                <template #icon> </template>
              </login-button>
            </q-form>
          </q-item-section>
        </q-item>
      </q-list>
    </section-band>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { LoginButton } from '@simsustech/quasar-components/authentication'
import PageHeader from 'src/components/shell/PageHeader.vue'
import PageState from 'src/components/States/PageState.vue'
import SectionBand from 'src/components/shell/SectionBand.vue'
import { useAdminSlimfactHealthCheckQuery } from 'src/queries/admin/slimfact.js'
import { useLang } from 'src/lang/index.js'
import { INTEGRATION_NAMES } from 'src/configuration.js'

/** The health check's own vocabulary: not deployed, not linked, or linked. */
const NOT_CONFIGURED = 'BAD_REQUEST'
const NOT_LINKED = 'UNAUTHORIZED'
const RENEW_WITHIN_SECONDS = 604800

const lang = useLang()

const {
  data: slimfactData,
  error: slimfactError,
  isLoading,
  refetch: refetchSlimfactHealthCheck
} = useAdminSlimfactHealthCheckQuery()

// Two of the health check's error codes are answers, not failures: an integration that is not
// deployed and one that is not linked both have a state of their own, and a page-level error would
// hide which one it is. Anything else is a failure the page has to name.
const notConfigured = computed(
  () => slimfactError.value?.message === NOT_CONFIGURED
)
const notLinked = computed(() => slimfactError.value?.message === NOT_LINKED)
const renewSoon = computed(
  () =>
    Boolean(slimfactData.value) &&
    (slimfactData.value?.exp ?? 0) - Date.now() / 1000 < RENEW_WITHIN_SECONDS
)
const failed = computed(
  () => slimfactError.value !== null && !notConfigured.value && !notLinked.value
)
const errorMessage = computed(() =>
  failed.value && slimfactError.value instanceof Error
    ? slimfactError.value.message
    : undefined
)

const integrations = computed(() => {
  // One word for the state: connected, or the connection needs fixing — the row's control says which
  // fix (nothing when the deployment does not serve SlimFact at all).
  const state =
    notConfigured.value || notLinked.value || renewSoon.value
      ? lang.value.integrations.failed
      : lang.value.integrations.connected
  return [
    {
      name: INTEGRATION_NAMES.slimfact,
      icon: 'i-mdi-swap-horizontal',
      state,
      needsLink: notLinked.value || renewSoon.value
    }
  ]
})

onMounted(async () => {
  await refetchSlimfactHealthCheck()
})
</script>
