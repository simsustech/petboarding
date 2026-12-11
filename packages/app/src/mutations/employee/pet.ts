import type { Pet } from '@petboarding/api/zod'
import { useMutation } from '@pinia/colada'
import { trpc } from '../../trpc.js'
import type { PET_ALERT_CONDITIONS } from '@petboarding/tools/constants'

export const useEmployeeCreatePetMutation = () => {
  const { ...rest } = useMutation({
    // The desk's id, not the session's: a created pet is scoped by the customer the form picked.
    mutation: (pet: Pet & { customerId: number }) =>
      trpc.employee.createPet.mutate(pet)
  })
  return {
    ...rest
  }
}

export const useEmployeeUpdatePetMutation = () => {
  const { ...rest } = useMutation({
    mutation: (pet: Pet) => trpc.employee.updatePet.mutate(pet)
  })
  return {
    ...rest
  }
}

export const useEmployeeSetPetRelation = () => {
  const { ...rest } = useMutation({
    mutation: ({
      petId1,
      petId2,
      rating
    }: {
      petId1: number
      petId2: number
      rating: number
    }) => trpc.employee.setPetRelation.mutate({ petId1, petId2, rating })
  })
  return {
    ...rest
  }
}

export const useEmployeeCreateAlert = () => {
  const { ...rest } = useMutation({
    mutation: ({
      petId,
      condition,
      startDate,
      endDate
    }: {
      petId: number
      condition: PET_ALERT_CONDITIONS
      startDate?: string | null
      endDate?: string | null
    }) =>
      trpc.employee.createAlert.mutate({ petId, condition, startDate, endDate })
  })
  return {
    ...rest
  }
}

export const useEmployeeUpdateAlert = () => {
  const { ...rest } = useMutation({
    mutation: ({
      id,
      condition,
      startDate,
      endDate
    }: {
      id: number
      condition: PET_ALERT_CONDITIONS
      startDate?: string | null
      endDate?: string | null
    }) =>
      trpc.employee.updateAlert.mutate({ id, condition, startDate, endDate })
  })
  return {
    ...rest
  }
}

export const useEmployeeDeleteAlert = () => {
  const { ...rest } = useMutation({
    mutation: ({ id }: { id: number }) =>
      trpc.employee.deleteAlert.mutate({ id })
  })
  return {
    ...rest
  }
}

export const useEmployeeDeletePetMutation = () => {
  const { ...rest } = useMutation({
    mutation: ({ id }: { id: number }) => trpc.employee.deletePet.mutate({ id })
  })
  return {
    ...rest
  }
}
