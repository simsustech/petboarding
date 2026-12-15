import type { ContactPerson } from '@petboarding/api/zod'
import { useMutation } from '@pinia/colada'
import { trpc } from '../../trpc.js'

export const useAccountCreateContactPersonMutation = () => {
  const { ...rest } = useMutation({
    mutation: (contactPerson: ContactPerson) =>
      trpc.user.createContactPerson.mutate(contactPerson)
  })
  return {
    ...rest
  }
}

export const useAccountUpdateContactPersonMutation = () => {
  const { ...rest } = useMutation({
    mutation: (contactPerson: ContactPerson) =>
      trpc.user.updateContactPerson.mutate(contactPerson)
  })
  return {
    ...rest
  }
}

/**
 * Removing a person the customer added. The API checks that the record is the caller's own, so the
 * dialog's answer is the only thing this page has to render.
 */
export const useAccountDeleteContactPersonMutation = () => {
  const { ...rest } = useMutation({
    mutation: (id: number) => trpc.user.deleteContactPerson.mutate({ id })
  })
  return { ...rest }
}
