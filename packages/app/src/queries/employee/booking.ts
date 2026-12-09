import { defineQuery, useQuery } from '@pinia/colada'
import { trpc } from '../../trpc.js'
import { ref } from 'vue'
import { date as dateUtil } from 'quasar'

export const useEmployeeGetBookingsQuery = defineQuery(() => {
  const customerId = ref<number | null>(null)
  const from = ref(
    dateUtil
      .subtractFromDate(new Date(), { years: 2 })
      .toISOString()
      .slice(0, 10)
  )
  const until = ref(
    dateUtil.addToDate(new Date(), { years: 1 }).toISOString().slice(0, 10)
  )

  const { data: bookings, ...rest } = useQuery({
    enabled: !import.meta.env.SSR,
    key: () => [
      'employeeGetBookings',
      customerId.value,
      from.value,
      until.value
    ],
    query: () =>
      trpc.employee.getBookings.query({
        // `null` is the app's "no filter" and the API's `optional(number)` rejects it, so the query
        // failed validation and answered nothing: the page listed no bookings at all.
        customerId: customerId.value ?? undefined,
        from: from.value,
        until: until.value
      })
  })

  return {
    bookings,
    customerId,
    from,
    until,
    ...rest
  }
})

export const useEmployeeGetBookingsByIdsQuery = defineQuery(() => {
  const ids = ref<number[]>([])

  const { data: bookings, ...rest } = useQuery({
    enabled: !import.meta.env.SSR,
    key: () => ['employeeGetBookingsByIds', ids.value],
    query: () =>
      trpc.employee.getBookingsByIds.query({
        ids: ids.value
      }),
    placeholderData: () => []
  })

  return {
    bookings,
    ids,
    ...rest
  }
})
