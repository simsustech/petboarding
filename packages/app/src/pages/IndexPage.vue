<template>
  <!-- The landing page takes the same frame as every public route: a head band that names the page,
       then the identity and what is being said today. It used to be two cards on the padding — a
       section without a title inside a box, which is the grammar the staff pages left behind. -->
  <q-page class="q-page--flush">
    <page-header
      :title="lang.welcome"
      class="px-6 pt-5 pb-3 border-b border-[var(--q-outline-variant)]"
    />

    <div class="flex flex-col gap-4 px-6 pt-4 pb-6 lg:flex-row lg:items-start">
      <div class="w-full shrink-0 lg:w-[18rem]">
        <!-- A plain `<img>`, not `<q-img>`: Quasar's image component decides what to put inside on the
             client (a loader, then the image once it decodes), so the server sends an empty box and
             the client hydrates different children — measured as a hydration mismatch on this page.
             The logo needs none of that machinery. -->
        <div class="flex flex-col items-center gap-1">
          <img :src="logo" :alt="title" style="max-width: 100px" />
          <!-- The identity line the header used to carry as a context string: a landing page names
               the business once, under its mark, rather than saying it twice in two type sizes. -->
          <p
            class="m-0 text-center text-[var(--q-title-small-size)] leading-[1.3] font-medium text-[var(--q-on-surface)]"
          >
            {{ title }}
          </p>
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
import { user } from '../oauth.js'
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

/**
 * An urgent announcement interrupts the person once, not on every visit. The ids that were already
 * read are kept per account, in the same storage the shell keeps the active role in, so a second
 * visit finds no new id and opens nothing.
 */
const seenKey = computed(() => {
  const account = user.value as { sub?: string; id?: string } | undefined
  return `seenAnnouncements:v1:${account?.sub ?? account?.id ?? 'anonymous'}`
})
const seen = () =>
  new Set<string>(
    ($q.localStorage.getItem(seenKey.value) as string[] | null) ?? []
  )

const recordSeen = (id: string) => {
  const ids = seen()
  ids.add(id)
  $q.localStorage.set(seenKey.value, [...ids])
}

/** One at a time: the next unseen announcement opens when the current one is acknowledged. */
const showNextUrgent = () => {
  const next = urgentAnnouncements.value?.find(
    (urgentAnnouncement) => !seen().has(String(urgentAnnouncement.id))
  )
  if (!next) return
  const id = String(next.id)
  let recorded = false
  const record = () => {
    if (recorded) return
    recorded = true
    recordSeen(id)
    showNextUrgent()
  }
  $q.dialog({
    title: next.title,
    message: next.message,
    persistent: true
  })
    .onOk(record)
    .onDismiss(record)
}

onMounted(async () => {
  await fetch('./logo.svg').then(() => {
    logo.value = './logo.svg'
  })
  await execute()
  await executeUrgentAnnouncements()
  showNextUrgent()
})
</script>
