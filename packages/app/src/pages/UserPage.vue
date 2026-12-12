<template>
  <q-page class="q-page--flush">
    <page-header :title="lang.account.title" :context="user?.email" />

    <page-state v-if="!user" state="loading" :rows="2" />

    <template v-else>
      <section-band :title="lang.account.messages.signIn">
        <div class="px-3 pt-3">
          <p
            class="max-w-[60ch] text-[13px] text-[var(--q-on-surface-variant)]"
          >
            {{ lang.account.messages.signInIntro }}
          </p>
          <field-list
            class="mb-3"
            :fields="signInFields"
            :keep-empty="true"
            wide
            wrap
          />
        </div>
        <q-list separator>
          <q-item clickable :href="emailChangeUri">
            <q-item-section avatar>
              <q-icon name="i-mdi-email-edit-outline" />
            </q-item-section>
            <q-item-section>
              <q-item-label>{{
                lang.account.messages.changeEmailAddress
              }}</q-item-label>
            </q-item-section>
            <q-item-section side>
              <q-icon name="i-mdi-chevron-right" />
            </q-item-section>
          </q-item>
          <q-item clickable :href="passwordChangeUri">
            <q-item-section avatar>
              <q-icon name="i-mdi-lock-reset" />
            </q-item-section>
            <q-item-section>
              <q-item-label>{{
                lang.account.messages.changePassword
              }}</q-item-label>
            </q-item-section>
            <q-item-section side>
              <q-icon name="i-mdi-chevron-right" />
            </q-item-section>
          </q-item>
          <q-item clickable data-testid="sign-out" @click="logout">
            <q-item-section avatar>
              <q-icon name="i-mdi-logout" />
            </q-item-section>
            <q-item-section>
              <q-item-label>{{ lang.account.messages.signOut }}</q-item-label>
            </q-item-section>
          </q-item>
        </q-list>
      </section-band>

      <section-band :title="lang.account.messages.boarding">
        <div class="px-3 py-3 flex flex-wrap items-center gap-3">
          <p
            class="max-w-[60ch] text-[13px] text-[var(--q-on-surface-variant)]"
          >
            {{ lang.account.messages.boardingIntro }}
          </p>
          <q-btn
            outline
            no-caps
            icon="i-mdi-account-circle-outline"
            data-testid="open-boarding"
            :label="lang.account.messages.openBoarding"
            to="/account"
          />
        </div>
      </section-band>
    </template>
  </q-page>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { user, oAuthClient } from '../oauth.js'
import { useLang } from '../lang/index.js'
import PageHeader from '../components/shell/PageHeader.vue'
import SectionBand from '../components/shell/SectionBand.vue'
import FieldList from '../components/shell/FieldList.vue'
import PageState from '../components/States/PageState.vue'

const lang = useLang()

const emailChangeUri =
  import.meta.env.VITE_OIDC_EMAIL_CHANGE_URI || `./interaction/email/change`
const passwordChangeUri =
  import.meta.env.VITE_OIDC_PASSWORD_CHANGE_URI ||
  `./interaction/password/change`

const signInFields = computed(() => [
  { label: lang.value.account.fields.email, value: user.value?.email },
  { label: lang.value.account.fields.name, value: user.value?.name }
])

const logout = () => {
  if (oAuthClient.value) oAuthClient.value.signOut({})
}
</script>
