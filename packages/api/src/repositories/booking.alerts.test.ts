import { afterEach, describe, expect, it } from 'vitest'
import { db } from '../kysely/index.js'
import { findBooking } from './booking.js'
import { PET_ALERT_CONDITIONS } from '@petboarding/tools/constants'

/**
 * An alert is a warning for the days it covers, not a permanent label on every
 * booking the pet ever had. `withPets` used to select alerts without a window,
 * so a window that closed years ago still showed up in the booking caption.
 *
 * The window is the booking's own stay: an alert that covered the stay still
 * applies (even if it has since closed), one that closed before it does not.
 */

const createdCustomerIds: number[] = []

const makeBooking = async ({
  startDate,
  endDate,
  alerts
}: {
  startDate: string
  endDate: string
  alerts: {
    condition: PET_ALERT_CONDITIONS
    startDate: string | null
    endDate: string | null
  }[]
}) => {
  const customer = await db
    .insertInto('customers')
    .values({
      gender: 'other',
      firstName: 'alert-test',
      lastName: 'fixture',
      address: '1 Test Street',
      city: 'Testville',
      postalCode: '1234 AB',
      telephoneNumber: '+31 20 000 0000',
      veterinarian: 'Dr. Example'
    })
    .returning('id')
    .executeTakeFirstOrThrow()
  createdCustomerIds.push(customer.id)

  const pet = await db
    .insertInto('pets')
    .values({
      name: 'alert-test-pet',
      species: 'dog',
      breed: 'mixed',
      gender: 'male',
      sterilized: true,
      birthDate: '2020-01-01',
      customerId: customer.id
    })
    .returning('id')
    .executeTakeFirstOrThrow()

  for (const alert of alerts) {
    await db
      .insertInto('petAlerts')
      .values({ ...alert, petId: pet.id })
      .execute()
  }

  const booking = await db
    .insertInto('bookings')
    .values({
      startDate,
      endDate,
      startTimeId: 1,
      endTimeId: 2,
      customerId: customer.id
    })
    .returning('id')
    .executeTakeFirstOrThrow()

  await db
    .insertInto('bookingPetKennel')
    .values({ bookingId: booking.id, petId: pet.id })
    .execute()

  return booking.id
}

const alertsOf = async (bookingId: number) => {
  const booking = await findBooking({ criteria: { id: bookingId } })
  return booking?.pets?.[0]?.alerts?.map((alert) => alert.condition) ?? []
}

afterEach(async () => {
  if (!createdCustomerIds.length) return
  await db
    .deleteFrom('customers')
    .where('id', 'in', createdCustomerIds)
    .execute()
  createdCustomerIds.length = 0
})

describe('booking pet alerts are scoped to the stay', () => {
  it('drops an alert whose window closed before the stay', async () => {
    const id = await makeBooking({
      startDate: '2026-02-01',
      endDate: '2026-02-11',
      alerts: [
        {
          condition: PET_ALERT_CONDITIONS.AGGRESSIVE,
          startDate: '2024-01-05',
          endDate: '2024-01-12'
        },
        {
          condition: PET_ALERT_CONDITIONS.DIABETIC,
          startDate: null,
          endDate: null
        }
      ]
    })

    expect(await alertsOf(id)).toEqual([PET_ALERT_CONDITIONS.DIABETIC])
  })

  it('keeps an alert that covered the stay, even after it has closed', async () => {
    const id = await makeBooking({
      startDate: '2024-01-02',
      endDate: '2024-01-12',
      alerts: [
        {
          condition: PET_ALERT_CONDITIONS.AGGRESSIVE,
          startDate: '2024-01-05',
          endDate: '2024-01-12'
        }
      ]
    })

    expect(await alertsOf(id)).toEqual([PET_ALERT_CONDITIONS.AGGRESSIVE])
  })

  it('drops an alert that only starts after the stay', async () => {
    const id = await makeBooking({
      startDate: '2024-01-02',
      endDate: '2024-01-06',
      alerts: [
        {
          condition: PET_ALERT_CONDITIONS.NEEDS_REST,
          startDate: '2024-02-01',
          endDate: null
        }
      ]
    })

    expect(await alertsOf(id)).toEqual([])
  })

  it('keeps an open-ended alert that started before the stay', async () => {
    const id = await makeBooking({
      startDate: '2026-02-01',
      endDate: '2026-02-11',
      alerts: [
        {
          condition: PET_ALERT_CONDITIONS.DIABETIC,
          startDate: '2025-01-01',
          endDate: null
        }
      ]
    })

    expect(await alertsOf(id)).toEqual([PET_ALERT_CONDITIONS.DIABETIC])
  })
})
