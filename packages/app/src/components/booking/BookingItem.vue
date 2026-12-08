<template>
  <q-item :class="getClasses()">
    <booking-item-content
      :model-value="modelValue"
      :show-icon="showIcon"
      :show-approval-buttons="showApprovalButtons"
      :show-edit-button="showEditButton"
      :status="status"
      @update="($event) => emit('update', $event)"
      @cancel="($event) => emit('cancel', $event)"
      @approve="($event) => emit('approve', $event)"
      @reject="($event) => emit('reject', $event)"
      @standby="($event) => emit('standby', $event)"
      @reply="($event) => emit('reply', $event)"
      @settle-cancelation="($event) => emit('settleCancelation', $event)"
    />

    <q-menu touch-position context-menu>
      <q-list dense>
        <q-item
          v-if="modelValue.customerId && onOpenCustomer"
          clickable
          @click="emit('openCustomer', { id: modelValue.customerId })"
        >
          <q-item-section>
            <q-item-label>{{
              lang.booking.messages.openCustomer
            }}</q-item-label>
          </q-item-section>
        </q-item>
        <q-item
          v-if="modelValue.id && onOpenBooking"
          clickable
          @click="
            emit('openBooking', {
              id: modelValue.id
            })
          "
        >
          <q-item-section>
            <q-item-label>{{ lang.booking.messages.openBooking }}</q-item-label>
          </q-item-section>
        </q-item>
        <q-item
          v-if="(modelValue.petIds || modelValue.pets) && onOpenPets"
          clickable
          :to="`/employee/pets/${(
            modelValue.petIds || modelValue.pets?.map((pet) => pet.id)
          ).join('/')}`"
        >
          <q-item-section>
            <q-item-label>{{ lang.booking.messages.openPets }}</q-item-label>
          </q-item-section>
        </q-item>
      </q-list>
    </q-menu>
  </q-item>
</template>

<script lang="ts">
export default {
  name: 'BookingItem'
}
</script>

<script setup lang="ts">
import { toRefs } from 'vue'

import { useLang } from '../../lang/index.js'
import type { Booking } from '@petboarding/api/zod'
import BookingItemContent from './BookingItemContent.vue'

export type OpenCustomerHandler = (payload: { id: number }) => void
export type OpenBookingHandler = (payload: { id: number }) => void
export type OpenPetsHandler = (payload: { ids: number[] }) => void

export interface Props {
  modelValue: Booking
  showIcon?: boolean
  showApprovalButtons?: boolean
  showEditButton?: boolean
  status?: 'arriving' | 'departing' | 'staying'
  onOpenCustomer?: OpenCustomerHandler
  onOpenBooking?: OpenBookingHandler
  onOpenPets?: OpenPetsHandler
}

const props = defineProps<Props>()

const emit = defineEmits<{
  (
    e: 'update',
    {
      data,
      done
    }: {
      data: Booking
      done: (success?: boolean) => void
    }
  ): void
  (
    e: 'cancel',
    {
      data,
      done
    }: {
      data: {
        booking: Booking
        reason: string
      }
      done: (success?: boolean) => void
    }
  ): void
  (
    e: 'approve',
    {
      data,
      done
    }: {
      data: Booking
      done: (success?: boolean) => void
    }
  ): void
  (
    e: 'reject',
    {
      data,
      done
    }: {
      data: Booking
      done: (success?: boolean) => void
    }
  ): void
  (
    e: 'standby',
    {
      data,
      done
    }: {
      data: Booking
      done: (success?: boolean) => void
    }
  ): void
  (
    e: 'reply',
    {
      data,
      done
    }: {
      data: Booking
      done: (success?: boolean) => void
    }
  ): void
  (
    e: 'settleCancelation',
    {
      data,
      done
    }: {
      data: Booking
      done: (success?: boolean) => void
    }
  ): void
  (
    e: 'openCustomer',
    {
      id
    }: {
      id: number
    }
  ): void
  (
    e: 'openBooking',
    {
      id
    }: {
      id: number
    }
  ): void
  (
    e: 'openPets',
    {
      ids
    }: {
      ids: number[]
    }
  ): void
}>()

const lang = useLang()

const currentDate = new Date().toISOString().slice(0, 10)
const { modelValue } = toRefs(props)
/**
 * A booking that already ended recedes onto the secondary surface. State is never painted here: it
 * is a chip on the row, one accent per row, so a band of four rows does not become four fills that
 * fight the band header (ADR 005 gives every state one meaning and one tone).
 */
const getClasses = () => ({
  'bg-$light-surface-container-low dark:bg-$dark-surface-container-low':
    modelValue.value.endDate < currentDate
})
</script>
