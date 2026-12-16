<template>
  <!-- The day's plan: what the staff said they would do today, who took it, and what is done. It is
       the same day the agenda opens (`/employee/plan/:date` and `/employee/agenda/:date` share the
       param), so the two pages describe one day rather than a rolling backlog. -->
  <q-page class="q-page--flush">
    <page-header
      :title="lang.plan.title"
      :context="formatDate(selectedDate)"
      class="px-6 pt-5 pb-3 border-b border-[var(--q-outline-variant)]"
    >
      <template #actions>
        <q-btn
          data-testid="create-task"
          unelevated
          no-caps
          color="primary"
          icon="i-mdi-plus"
          :label="lang.plan.addTask"
          @click="openCreate"
        />
        <date-input
          data-testid="plan-date"
          class="flex-none"
          :model-value="selectedDate"
          hide-bottom-space
          format="DD-MM-YYYY"
          clearable
          :date="{ noUnset: true, firstDayOfWeek: '1' }"
          :icons="{ event: 'i-mdi-event', clear: 'i-mdi-clear' }"
          @update:model-value="setDate"
        />
      </template>
    </page-header>

    <page-state
      v-if="failed"
      state="error"
      :error="errorMessage"
      @retry="refetch"
    />
    <page-state v-else-if="isLoading" state="loading" :rows="5" />
    <!-- The empty day offers the same control the head band does: an empty board states how to put
         something on it, which is what `empty-first` exists for. -->
    <page-state
      v-else-if="!tasks?.length"
      state="empty-first"
      :create-label="lang.plan.addTask"
      @create="openCreate"
    />

    <template v-else>
      <!-- The person's own list first: a plan opens on what is theirs to do, not on the board. -->
      <section-band
        :title="lang.plan.mine"
        :count="mine.length"
        data-testid="plan-mine"
      >
        <q-list separator>
          <q-item v-if="!mine.length" data-testid="mine-empty">
            <q-item-section>
              <q-item-label>{{ lang.plan.nothingMine }}</q-item-label>
            </q-item-section>
          </q-item>
          <q-item v-for="task in mine" :key="task.id" data-testid="task-row">
            <q-item-section avatar>
              <q-checkbox
                :model-value="task.status === 'done'"
                :aria-label="lang.plan.done"
                color="primary"
                @update:model-value="(done) => setStatus(task, done === true)"
              />
            </q-item-section>
            <q-item-section>
              <q-item-label :class="{ 'line-through': task.status === 'done' }">
                {{ task.title }}
              </q-item-label>
              <q-item-label v-if="task.note" caption>{{
                task.note
              }}</q-item-label>
            </q-item-section>
            <q-item-section side>
              <q-btn
                flat
                dense
                no-caps
                data-testid="release-task"
                :label="lang.plan.release"
                @click="release(task)"
              />
            </q-item-section>
          </q-item>
        </q-list>
      </section-band>

      <!-- Then what nobody has taken: claimable by whoever is standing there. -->
      <section-band
        :title="lang.plan.unclaimed"
        :count="unclaimed.length"
        data-testid="plan-unclaimed"
      >
        <q-list separator>
          <q-item v-if="!unclaimed.length">
            <q-item-section>
              <q-item-label>{{ lang.plan.nothingUnclaimed }}</q-item-label>
            </q-item-section>
          </q-item>
          <q-item
            v-for="task in unclaimed"
            :key="task.id"
            data-testid="task-row"
          >
            <q-item-section>
              <q-item-label>{{ task.title }}</q-item-label>
              <q-item-label v-if="task.note" caption>{{
                task.note
              }}</q-item-label>
            </q-item-section>
            <q-item-section side>
              <q-btn
                unelevated
                dense
                no-caps
                data-testid="claim-task"
                :label="lang.plan.take"
                @click="claim(task)"
              />
            </q-item-section>
          </q-item>
        </q-list>
      </section-band>

      <!-- And what another person holds, read-only: the board states it so an unclaimed row never
           looks like an unowned one. -->
      <section-band
        v-if="others.length"
        :title="lang.plan.others"
        :count="others.length"
        data-testid="plan-others"
      >
        <q-list separator>
          <q-item v-for="task in others" :key="task.id" data-testid="task-row">
            <q-item-section>
              <q-item-label>{{ task.title }}</q-item-label>
              <q-item-label v-if="task.note" caption>{{
                task.note
              }}</q-item-label>
            </q-item-section>
            <q-item-section side>
              <q-item-label caption>{{ lang.plan.taken }}</q-item-label>
            </q-item-section>
          </q-item>
        </q-list>
      </section-band>
    </template>

    <responsive-dialog
      ref="createDialogRef"
      :title="lang.plan.addTask"
      :submit-label="lang.save"
      @submit="create"
    >
      <q-form class="column q-gutter-y-md">
        <q-input
          v-model="form.title"
          outlined
          :label="lang.plan.fields.title"
          :rules="[(v) => !!v || lang.plan.fields.titleRequired]"
          autofocus
        />
        <q-input
          v-model="form.note"
          outlined
          type="textarea"
          autogrow
          :label="lang.plan.fields.note"
        />
        <q-checkbox
          v-model="form.assignToMe"
          :label="lang.plan.fields.assignToMe"
        />
      </q-form>
    </responsive-dialog>
  </q-page>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useQueryCache } from '@pinia/colada'
import { ResponsiveDialog } from '@simsustech/quasar-components'
import PageHeader from '../../components/shell/PageHeader.vue'
import PageState from '../../components/States/PageState.vue'
import SectionBand from '../../components/shell/SectionBand.vue'
import { DateInput } from '@simsustech/quasar-components/form'
import { useLang } from '../../lang/index.js'

import {
  useEmployeeClaimTaskMutation,
  useEmployeeCreateTaskMutation,
  useEmployeeGetTasksByDateQuery,
  useEmployeeReleaseTaskMutation,
  useEmployeeSetTaskStatusMutation,
  type Task
} from '../../queries/employee/task.js'

const lang = useLang()
const route = useRoute()
const router = useRouter()
const queryCache = useQueryCache()

const today = () => new Date().toISOString().slice(0, 10)
const { tasks, callerAccountId, selectedDate, isLoading, refetch } =
  useEmployeeGetTasksByDateQuery()

/** The date in the URL is the date on screen; a link to another day is a fetch, not a second state. */
if (typeof route.params.date === 'string' && route.params.date) {
  selectedDate.value = route.params.date
}
if (!route.params.date) {
  router.replace({ path: `/employee/plan/${selectedDate.value}` })
}
watch(
  () => route.params.date,
  (date) => {
    if (typeof date === 'string' && date) selectedDate.value = date
  }
)
const setDate = (value: string | null) => {
  const date = value || today()
  selectedDate.value = date
  router.replace({ path: `/employee/plan/${date}` })
}

const formatDate = (value: string) => {
  const [year, month, day] = value.split('-')
  return `${day}-${month}-${year}`
}

/**
 * The caller's own id decides the three bands. The server compares the same id on claim, so a row
 * shown as "mine" is a row the server would also let that account complete.
 */
const myId = computed(() => callerAccountId.value)
const mine = computed(() =>
  (tasks.value ?? []).filter(
    (task) => myId.value !== null && task.assignedAccountId === myId.value
  )
)
const unclaimed = computed(() =>
  (tasks.value ?? []).filter((task) => task.assignedAccountId === null)
)
const others = computed(() =>
  (tasks.value ?? []).filter(
    (task) =>
      task.assignedAccountId !== null && task.assignedAccountId !== myId.value
  )
)

/** A read that failed is not an empty day: the two states are what this pair separates. */
const failed = computed(
  () =>
    queryCache.get(['employeeTasksByDate', selectedDate.value])?.state.value
      .status === 'error'
)
const errorMessage = computed(() => {
  const error = queryCache.get(['employeeTasksByDate', selectedDate.value])
    ?.state.value.error
  return error instanceof Error ? error.message : ''
})

const refresh = async () => {
  await queryCache.invalidateQueries({ key: ['employeeTasksByDate'] })
  await refetch()
}

const { mutateAsync: setTaskStatus } = useEmployeeSetTaskStatusMutation()
const { mutateAsync: claimTask } = useEmployeeClaimTaskMutation()
const { mutateAsync: releaseTask } = useEmployeeReleaseTaskMutation()
const { mutateAsync: createTask } = useEmployeeCreateTaskMutation()

const setStatus = async (task: Task, done: boolean) => {
  await setTaskStatus({ id: task.id, status: done ? 'done' : 'open' })
  await refresh()
}
const claim = async (task: Task) => {
  await claimTask({ id: task.id })
  await refresh()
}
const release = async (task: Task) => {
  await releaseTask({ id: task.id })
  await refresh()
}

const createDialogRef = ref<typeof ResponsiveDialog>()
const form = ref({ title: '', note: '', assignToMe: true })
// The kit's dialog exposes `functions`, not a bare method: `open()` is the documented entry
// point and `done(true)` inside `onSubmit` is what closes it (there is no `close()` on the handle).
const openCreate = () => createDialogRef.value?.functions.open()
const create: InstanceType<
  typeof ResponsiveDialog
>['$props']['onSubmit'] = async ({ done }) => {
  if (!form.value.title) return
  await createTask({
    date: selectedDate.value,
    title: form.value.title,
    note: form.value.note || null,
    assignToMe: form.value.assignToMe
  })
  form.value = { title: '', note: '', assignToMe: true }
  await refresh()
  done(true)
}
</script>
