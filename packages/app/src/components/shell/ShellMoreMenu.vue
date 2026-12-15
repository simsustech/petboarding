<template>
  <!-- The frame's overflow: terms, privacy, the guide, support, language and dark mode. It lives in
       the rail on a desktop and in the phone's header, so it is one component rather than two copies
       of the same menu drifting apart. -->
  <!-- The bar's second icon control, so it carries the same ≥44px hit box the menu button does
       (contract §4.1); a dense round button is 28px and fails the phone guard on its own. -->
  <q-btn
    icon="i-mdi-more-vert"
    flat
    round
    class="min-h-44px min-w-44px"
    :aria-label="lang.moreOptions"
  >
    <q-menu>
      <q-list>
        <!-- The shop's notices: the page was reachable by typing its URL and by nothing else. -->
        <q-item :to="{ name: 'information' }">
          <q-item-section avatar>
            <q-icon name="i-mdi-information-outline" />
          </q-item-section>
          <q-item-section>
            <q-item-label>{{ lang.information.title }}</q-item-label>
          </q-item-section>
        </q-item>

        <q-item clickable href="/print/termsandconditions" target="_blank">
          <q-item-section avatar>
            <q-icon name="i-mdi-document" />
          </q-item-section>
          <q-item-section>
            <q-item-label>{{ lang.termsAndConditions }}</q-item-label>
          </q-item-section>
        </q-item>
        <q-item clickable href="/print/privacypolicy" target="_blank">
          <q-item-section avatar>
            <q-icon name="i-mdi-document" />
          </q-item-section>
          <q-item-section>
            <q-item-label>{{ lang.privacyPolicy }}</q-item-label>
          </q-item-section>
        </q-item>

        <q-item
          :href="`https://www.petboarding.app/${$q.lang.isoName === 'en-US' ? '' : $q.lang.isoName.slice(0, 2)}/guide/`"
          target="_blank"
        >
          <q-item-section avatar>
            <q-icon name="i-mdi-link" />
          </q-item-section>
          <q-item-section>
            <q-item-label>{{ lang.documentation }}</q-item-label>
          </q-item-section>
        </q-item>
        <q-item v-if="configuration.SUPPORT_EMAIL">
          <q-item-section avatar>
            <q-icon name="i-mdi-email" />
          </q-item-section>
          <q-item-section>
            <q-item-label>{{ configuration.SUPPORT_EMAIL }}</q-item-label>
          </q-item-section>
        </q-item>

        <q-language-select
          :model-value="locale"
          :language-imports="languageImports"
          :locales="languageLocales"
          is-item
        />
        <q-item>
          <q-item-section>
            <q-item-label>{{ lang.darkMode }}</q-item-label>
          </q-item-section>
          <q-item-section side>
            <q-toggle
              :model-value="$q.dark.isActive"
              checked-icon="i-mdi-moon-and-stars"
              unchecked-icon="i-mdi-brightness-7"
              size="2em"
              @update:model-value="$q.dark.set"
            />
          </q-item-section>
        </q-item>
      </q-list>
    </q-menu>
  </q-btn>
</template>

<script setup lang="ts">
import { useQuasar } from 'quasar'
import { QLanguageSelect } from '@simsustech/quasar-components'
import { useLang } from '../../lang/index.js'
import {
  useConfiguration,
  languageImports,
  languageLocales
} from '../../configuration.js'
import type { Locales } from '@simsustech/quasar-components/form'

const $q = useQuasar()
const lang = useLang()
const configuration = useConfiguration()

// The locale is the app's, not this menu's: the menu asks for the change, and the layout loads the
// three language bundles a switch needs (it already owns that watch).
const locale = defineModel<Locales>('locale', { required: true })
</script>
