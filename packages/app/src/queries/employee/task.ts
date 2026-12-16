import { useQuery } from '@pinia/colada'
import { useMutation } from '@pinia/colada'
import { trpc } from '../../trpc.js'
import { computed, ref } from 'vue'

export type Task = {
  id: number
  date: string
  title: string
  note: string | null
  assignedAccountId: number | null
  status: string
}

/**
 * The day the plan is showing, and the task list for it. One query per date: the plan is a day, not
 * a rolling backlog, and two days on one screen would make "done" ambiguous.
 */
export const useEmployeeGetTasksByDateQuery = () => {
  const selectedDate = ref(new Date().toISOString().slice(0, 10))

  const { data, ...rest } = useQuery({
    enabled: !import.meta.env.SSR,
    key: () => ['employeeTasksByDate', selectedDate.value],
    query: () =>
      trpc.employee.getTasksByDate.query({ date: selectedDate.value })
  })

  // The day's tasks and the account asking for them travel together: the page's three bands split
  // on that id, and only the server knows it.
  return {
    // `computed`, not `data.value?.…`: a composable that reads the ref once hands the caller the
    // value it had at setup — `undefined` on a page that fetched nothing yet, and it never updates.
    tasks: computed(() => data.value?.tasks),
    callerAccountId: computed(() => data.value?.callerAccountId ?? null),
    selectedDate,
    ...rest
  }
}

/**
 * One write per action a person takes on a row: done, take it, give it back, or add one. The day's
 * query is invalidated after each, so the bands cannot disagree with the row that was just acted on.
 */
export const useEmployeeSetTaskStatusMutation = () => {
  const { mutateAsync, ...rest } = useMutation({
    mutation: ({ id, status }: { id: number; status: 'open' | 'done' }) =>
      trpc.employee.setTaskStatus.mutate({ id, status })
  })
  return { mutateAsync, ...rest }
}

export const useEmployeeClaimTaskMutation = () => {
  const { mutateAsync, ...rest } = useMutation({
    mutation: ({ id }: { id: number }) => trpc.employee.claimTask.mutate({ id })
  })
  return { mutateAsync, ...rest }
}

export const useEmployeeReleaseTaskMutation = () => {
  const { mutateAsync, ...rest } = useMutation({
    mutation: ({ id }: { id: number }) =>
      trpc.employee.releaseTask.mutate({ id })
  })
  return { mutateAsync, ...rest }
}

export const useEmployeeCreateTaskMutation = () => {
  const { mutateAsync, ...rest } = useMutation({
    mutation: (task: {
      date: string
      title: string
      note?: string | null
      assignToMe?: boolean
    }) => trpc.employee.createTask.mutate(task)
  })
  return { mutateAsync, ...rest }
}
