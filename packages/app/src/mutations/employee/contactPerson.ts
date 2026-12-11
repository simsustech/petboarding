import type { ContactPerson } from '@petboarding/api/zod'
import { useMutation } from '@pinia/colada'
import { trpc } from '../../trpc.js'

export const useEmployeeCreateContactPersonMutation = () => {
  const { ...rest } = useMutation({
    // The customer the desk has open is part of the mutation's input, so it is required here too.
    mutation: (contactPerson: ContactPerson & { customerId: number }) =>
      trpc.employee.createContactPerson.mutate(contactPerson)
  })
  return {
    ...rest
  }
}
