<template>
  <!-- The account landing is an index of destinations, not a dashboard: one band, one row per place
       the customer manages. It had been five naked list rows on the padding, so the page that decides
       where a customer goes next was the one page with nothing arranged. -->
  <q-page class="q-page--flush">
    <page-header :title="lang.account.title" />

    <section-band :title="lang.account.title">
      <dashboard-account-menu-list class="max-w-[36rem]" />
    </section-band>
  </q-page>
</template>

<script setup lang="ts">
import DashboardAccountMenuList from '../components/dashboard/DashboardAccountMenuList.vue'
import PageHeader from '../components/shell/PageHeader.vue'
import SectionBand from '../components/shell/SectionBand.vue'
import { useLang } from '../lang/index.js'

const lang = useLang()
</script>
