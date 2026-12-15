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

export const useEmployeeUpdateContactPersonMutation = () => {
  const { mutateAsync, ...rest } = useMutation({
    // The record on screen carries its own id; the customer it belongs to is the API's read, so an
    // edit can never move a person to another customer.
    mutation: (contactPerson: ContactPerson) =>
      trpc.employee.updateContactPerson.mutate(contactPerson)
  })
  return { mutateAsync, ...rest }
}

export const useEmployeeDeleteContactPersonMutation = () => {
  const { mutateAsync, ...rest } = useMutation({
    mutation: ({ id }: { id: number }) =>
      trpc.employee.deleteContactPerson.mutate({ id })
  })
  return { mutateAsync, ...rest }
}
