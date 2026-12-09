<template>
  <!-- The landing page takes the same frame as every public route: a head band that names the page,
       then the identity and what is being said today. It used to be two cards on the padding — a
       section without a title inside a box, which is the grammar the staff pages left behind. -->
  <q-page class="q-page--flush">
    <page-header
      :title="lang.welcome"
      :context="title"
      class="px-6 pt-5 pb-3 border-b border-[var(--q-outline-variant)]"
    />

    <div class="flex flex-col gap-4 px-6 pt-4 pb-6 lg:flex-row lg:items-start">
      <div class="w-full shrink-0 lg:w-[18rem]">
        <!-- A plain `<img>`, not `<q-img>`: Quasar's image component decides what to put inside on the
             client (a loader, then the image once it decodes), so the server sends an empty box and
             the client hydrates different children — measured as a hydration mismatch on this page.
             The logo needs none of that machinery. -->
        <div class="flex justify-center">
          <img :src="logo" :alt="title" style="max-width: 100px" />
        </div>
        <!-- The destinations the page offers. The list owns its rows, so it is not banded: a band's
             title over a list of links would say what the links already say. -->
        <dashboard-home-menu-list class="mt-4" />
      </div>

      <div class="min-w-0 flex-1">
        <!-- The list carries its own header line (`lang.announcement.title`), so the box around it is
             the band without repeating the title above it. -->
        <div
          class="border border-solid border-[var(--q-outline-variant)] rounded-[3px] overflow-hidden"
        >
          <announcements-list
            v-if="announcements?.length"
            :model-value="announcements"
          />
          <div
            v-else
            class="px-3 py-6 text-center text-[13px] text-[var(--q-on-surface-variant)]"
          >
            {{ lang.announcement.messages.none }}
          </div>
        </div>
      </div>
    </div>
  </q-page>
</template>

<script setup lang="ts">
import AnnouncementsList from '../components/announcement/AnnouncementsList.vue'
import { useConfiguration } from '../configuration.js'
import { computed, onMounted, ref } from 'vue'
import petboardingLogo from '../assets/logo.svg'
import { useQuasar } from 'quasar'
import DashboardHomeMenuList from 'src/components/dashboard/DashboardHomeMenuList.vue'
import PageHeader from '../components/shell/PageHeader.vue'
import { useLang } from '../lang/index.js'
import {
  usePublicGetAnnouncementsQuery,
  usePublicGetUrgentAnnouncementsQuery
} from 'src/queries/public'

const configuration = useConfiguration()
const $q = useQuasar()
const lang = useLang()

const title = computed(() => configuration.value.TITLE)
const logo = ref(petboardingLogo)

const { announcements, refetch: execute } = usePublicGetAnnouncementsQuery()
const { urgentAnnouncements, refetch: executeUrgentAnnouncements } =
  usePublicGetUrgentAnnouncementsQuery()

onMounted(async () => {
  await fetch('./logo.svg').then(() => {
    logo.value = './logo.svg'
  })
  await execute()
  await executeUrgentAnnouncements()
  if (urgentAnnouncements.value) {
    for (const urgentAnnouncement of urgentAnnouncements.value) {
      $q.dialog({
        title: urgentAnnouncement.title,
        message: urgentAnnouncement.message,
        persistent: true
      })
    }
  }
})
</script>
