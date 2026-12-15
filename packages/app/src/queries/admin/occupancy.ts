import { defineQuery, useQuery } from '@pinia/colada'
import { trpc } from '../../trpc.js'
import { ref, type Ref } from 'vue'
import {
  BOOKING_STATUS,
  DAYCARE_DATE_STATUS
} from '@petboarding/tools/constants'

export const useAdminGetOccupancyQuery = defineQuery(() => {
  const date = ref(new Date().toISOString().slice(0, 10))

  const { data: bookingOccupancy, ...restBookingOccupancy } = useQuery({
    enabled: !import.meta.env.SSR,
    key: () => ['adminGetBookingOccupancy', date.value],
    query: () =>
      trpc.admin.getBookingOccupancy.query({
        date: date.value,
        status: BOOKING_STATUS.APPROVED
      })
  })

  const { data: daycareOccupancy, ...restDaycareOccupancy } = useQuery({
    enabled: !import.meta.env.SSR,
    key: () => ['adminGetDaycareOccupancy', date.value],
    query: () =>
      trpc.admin.getDaycareOccupancy.query({
        date: date.value,
        status: DAYCARE_DATE_STATUS.APPROVED
      })
  })

  const rest = {
    refetch: async () => {
      await restBookingOccupancy.refetch()
      await restDaycareOccupancy.refetch()
    }
  }
  return {
    bookingOccupancy,
    daycareOccupancy,
    date,
    ...rest
  }
})

/**
 * The selected day split by building, for both kinds of stay. A month total answers "how busy",
 * this answers "where" — the question a manager has when one building is full and the other is not.
 * The key carries both the date and the kind, so switching the day refetches the pairs together.
 */
export const useAdminGetDayOccupancyByBuildingQuery = (options: {
  date: Ref<string>
}) => {
  const { data: bookingsByBuilding } = useQuery({
    enabled: !import.meta.env.SSR,
    key: () => [
      'adminGetDayOccupancyByBuilding',
      options.date.value,
      'booking'
    ],
    query: () =>
      trpc.admin.getDayOccupancyByBuilding.query({
        date: options.date.value,
        kind: 'booking'
      })
  })

  const { data: daycareByBuilding } = useQuery({
    enabled: !import.meta.env.SSR,
    key: () => [
      'adminGetDayOccupancyByBuilding',
      options.date.value,
      'daycare'
    ],
    query: () =>
      trpc.admin.getDayOccupancyByBuilding.query({
        date: options.date.value,
        kind: 'daycare'
      })
  })

  return { bookingsByBuilding, daycareByBuilding }
}
