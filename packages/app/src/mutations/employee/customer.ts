import type { Customer } from '@petboarding/api/zod'
import { useMutation } from '@pinia/colada'
import { trpc } from '../../trpc.js'

export const useEmployeeCreateCustomerMutation = () => {
  const { ...rest } = useMutation({
    mutation: (customer: Customer) =>
      trpc.employee.createCustomer.mutate(customer)
  })
  return {
    ...rest
  }
}

export const useEmployeeUpdateCustomerMutation = () => {
  const { ...rest } = useMutation({
    mutation: (customer: Customer) =>
      trpc.employee.updateCustomer.mutate(customer)
  })
  return {
    ...rest
  }
}
