<template>
  <!-- The landing page takes the same frame as every public route: a head band that names the page,
       then the identity and what is being said today. It used to be two cards on the padding — a
       section without a title inside a box, which is the grammar the staff pages left behind. -->
  <q-page class="q-page--flush">
    <page-header
      :title="lang.welcome"
      class="px-6 pt-5 pb-3 border-b border-[var(--q-outline-variant)]"
    />

    <!-- Three bands, and they are the same three whether or not anyone is signed in: only the
         number of rows inside Menu changes (a visitor gets Login and Availability, staff get the
         role destinations). The identity line is a hairline strip, not a card in a card. -->
    <section
      class="flex items-center gap-3 px-6 py-4 border-b border-solid border-[var(--q-outline-variant)]"
    >
      <img :src="logo" :alt="title" class="h-11 w-auto shrink-0" />
      <div class="min-w-0">
        <p
          class="m-0 truncate text-[var(--q-title-small-size)] leading-[1.25] font-medium text-[var(--q-on-surface)]"
        >
          {{ title }}
        </p>
      </div>
    </section>

    <div
      class="grid grid-cols-1 lg:grid-cols-2 lg:divide-x lg:divide-solid lg:divide-[var(--q-outline-variant)]"
    >
      <section-band :title="lang.navigation.menu">
        <dashboard-home-menu-list />
      </section-band>
      <section-band :title="lang.announcement.title">
        <announcements-list
          v-if="announcements?.length"
          hide-title
          :model-value="announcements"
        />
        <!-- A failed read is not "there are none": the band states the failure and offers the retry,
             because an empty announcement list and an unreachable one read the same otherwise. -->
        <page-state
          v-else-if="announcementsFailed"
          state="error"
          :error="announcementsErrorText"
          @retry="execute"
        />
        <p
          v-else
          class="px-3 py-6 text-center text-[var(--q-body-small-size)] text-[var(--q-on-surface-variant)]"
        >
          {{ lang.announcement.messages.none }}
        </p>
      </section-band>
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
import SectionBand from '../components/shell/SectionBand.vue'
import PageState from '../components/States/PageState.vue'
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

const {
  announcements,
  refetch: execute,
  status: announcementsStatus,
  error: announcementsError
} = usePublicGetAnnouncementsQuery()
// The four states: pending is the band's skeleton, error is the failure, empty is the sentence.
const announcementsFailed = computed(
  () => announcementsStatus.value === 'error'
)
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
