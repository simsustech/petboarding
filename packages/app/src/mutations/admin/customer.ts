import type { Customer } from '@petboarding/api/zod'
import { useMutation } from '@pinia/colada'
import { trpc } from '../../trpc.js'

export const useAdminCreateCustomerMutation = () => {
  const { ...rest } = useMutation({
    mutation: (customer: Customer) => trpc.admin.createCustomer.mutate(customer)
  })
  return { ...rest }
}

export const useAdminUpdateCustomerMutation = () => {
  const { ...rest } = useMutation({
    mutation: (customer: Customer) => trpc.admin.updateCustomer.mutate(customer)
  })
  return { ...rest }
}
