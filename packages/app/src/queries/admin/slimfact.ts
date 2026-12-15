import { defineQuery, useMutation, useQuery } from '@pinia/colada'
import { trpc } from '../../trpc.js'
import { user } from '../../oauth.js'
import { computed } from 'vue'

export const useAdminSlimfactHealthCheckQuery = defineQuery(() => {
  // Arm only for admins, so non-admins never issue the health check (401s).
  const isAdmin = computed(
    () => user.value?.roles?.includes('administrator') ?? false
  )
  const { data, ...rest } = useQuery({
    enabled: !import.meta.env.SSR && isAdmin,
    key: () => ['adminSlimfactHealthCheck'],
    query: () => trpc.admin.slimfactHealthcheck.query()
  })

  return {
    data,
    ...rest
  }
})

/**
 * Severing the link changes what the health check answers, so the page refetches it after the
 * mutation: the row then states "not linked" and offers the login control, without a reload.
 */
export const useAdminSlimfactDisconnectMutation = () => {
  const { ...rest } = useMutation({
    mutation: () => trpc.admin.slimfactDisconnect.mutate()
  })
  return { ...rest }
}
