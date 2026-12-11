<template>
  <!-- The signed-in person's own page: the account menu and the one fact it changes, the email
       address. It was a padded page of two cards; a card grid is what the operator reads when they
       are looking for a destination, so the destinations are a band of rows. -->
  <q-page class="q-page--flush">
    <page-header :title="lang.account.title" :context="user?.email" />

    <page-state v-if="!user" state="loading" :rows="2" />

    <template v-else>
      <section-band :title="lang.account.title">
        <dashboard-account-menu-list />
      </section-band>

      <section-band :title="lang.account.fields.email">
        <q-list separator>
          <q-item>
            <q-item-section>
              <q-item-label>{{ user.email }}</q-item-label>
            </q-item-section>
          </q-item>
          <q-item clickable :href="emailChangeUri">
            <q-item-section>
              <q-item-label>
                {{ lang.account.messages.changeEmailAddress }}
              </q-item-label>
            </q-item-section>
          </q-item>
        </q-list>
      </section-band>
    </template>
  </q-page>
</template>

<script setup lang="ts">
import { user } from '../oauth.js'
import { useLang } from '../lang/index.js'
import PageHeader from '../components/shell/PageHeader.vue'
import SectionBand from '../components/shell/SectionBand.vue'
import PageState from '../components/States/PageState.vue'
import DashboardAccountMenuList from '../components/dashboard/DashboardAccountMenuList.vue'

const lang = useLang()
const emailChangeUri =
  import.meta.env.VITE_OIDC_EMAIL_CHANGE_URI || `./interaction/email/change`
</script>
