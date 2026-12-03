<template>
  <q-page padding>
    <page-header :title="lang.overview.title" :context="lang.employee" />
    <div class="row">
      <dashboard-employee-menu-list class="col-12 col-md-4" />
    </div>
  </q-page>
</template>

<script setup lang="ts">
import DashboardEmployeeMenuList from 'src/components/dashboard/DashboardEmployeeMenuList.vue'
import PageHeader from '../components/shell/PageHeader.vue'
import { useLang } from '../lang/index.js'

const lang = useLang()
</script>
