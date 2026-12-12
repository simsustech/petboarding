import { defineQuery, useQuery } from '@pinia/colada'
import { ref } from 'vue'
import { trpc } from '../../trpc.js'

/** The administrator's complete record (ADR 007): the address block lives here and nowhere else. */
export const useAdminGetCustomerQuery = defineQuery(() => {
  const customerId = ref<number | null>(null)

  const { data: customer, ...rest } = useQuery({
    enabled: !import.meta.env.SSR,
    key: () => ['adminGetCustomer', customerId.value],
    query: () => trpc.admin.getCustomer.query({ id: customerId.value ?? 0 })
  })

  return {
    customer,
    customerId,
    ...rest
  }
})

export const useAdminSearchCustomersQuery = defineQuery(() => {
  const searchPhrase = ref('')

  const { data: customers, ...rest } = useQuery({
    enabled: !import.meta.env.SSR,
    key: () => ['adminSearchCustomers', searchPhrase.value],
    query: () =>
      trpc.admin.searchCustomers.query({
        searchPhrase: searchPhrase.value
      }),
    placeholderData: () => []
  })

  return {
    customers,
    searchPhrase,
    ...rest
  }
})
