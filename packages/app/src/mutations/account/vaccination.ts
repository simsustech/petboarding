import type { Vaccination } from '@petboarding/api/zod'
import { useMutation } from '@pinia/colada'
import { trpc } from '../../trpc.js'

/** A customer records their own pet's certificate; the API refuses a pet that is not theirs. */
export const useUserCreateVaccinationMutation = () => {
  const { ...rest } = useMutation({
    mutation: (vaccination: Vaccination) =>
      trpc.user.createVaccination.mutate(vaccination)
  })
  return {
    ...rest
  }
}
