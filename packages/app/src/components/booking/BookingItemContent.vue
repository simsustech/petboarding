<template>
  <q-item-section v-if="showIcon" avatar>
    <q-icon
      v-if="modelValue.status"
      :name="BOOKING_ICON[modelValue.status!.status]"
      :color="BOOKING_ICON_COLOR[modelValue.status!.status]"
      :data-testid="`booking-item-icon-${modelValue.status!.status}`"
      size="1.8rem"
    >
      <q-tooltip>
        {{ lang.booking.helpers.status[modelValue.status!.status] }}
      </q-tooltip>
    </q-icon>
  </q-item-section>

  <q-item-section>
    <!-- One line, one accent. The row is read across: who, when, how long, what state, what the desk
         must know, what it costs. Each piece is a column with a fixed measure, so the pieces line up
         down the band instead of each row restating a sentence; the pieces wrap rather than truncate
         the row on a phone. -->
    <div class="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0 w-full">
      <!-- Pets first, the way the desk says it out loud, then the owner it belongs to. -->
      <span class="min-w-0 truncate text-[13px]">
        <span v-if="petNames" class="font-medium">{{ petNames }}</span>
        <span
          v-if="modelValue.customer"
          class="text-[var(--q-on-surface-variant)]"
          >{{ petNames ? '·' : '' }} {{ modelValue.customer.lastName }}</span
        >
      </span>

      <span
        v-if="showStayDates"
        class="font-mono text-[12px] whitespace-nowrap"
      >
        {{ stayDates }}
      </span>
      <span v-else class="font-mono text-[12px] whitespace-nowrap">{{
        startTimeName
      }}</span>
      <span
        class="font-mono text-[11.5px] whitespace-nowrap text-[var(--q-on-surface-variant)]"
        >{{ modelValue.days }} {{ lang.booking.days }}</span
      >

      <q-badge
        v-if="statusColor"
        :color="statusColor"
        :text-color="statusInk"
        class="whitespace-nowrap"
        :data-testid="`booking-item-status-${modelValue.status?.status}`"
        >{{ statusLabel }}</q-badge
      >

      <span
        v-if="modelValue.costs?.totalIncludingTax"
        class="ml-auto font-mono text-[12px] whitespace-nowrap"
      >
        <price
          :model-value="modelValue.costs.totalIncludingTax"
          :currency="configuration.CURRENCY"
        />
      </span>

      <span
        v-if="noteText"
        class="min-w-48 md:min-w-0 text-[12px]"
        :class="[
          noteMuted,
          stackNotes ? 'basis-full w-full' : 'flex-1 truncate'
        ]"
      >
        <q-icon v-if="noteIcon" :name="noteIcon" size="14px" class="mr-1" />
        {{ noteText }}
      </span>
    </div>
  </q-item-section>
  <q-item-section side>
    <div class="items-center min-w-56px grid grid-cols-12 grid-flow-row">
      <div class="col-span-12 md:col-span-6">
        <invoice-button
          v-if="
            configuration.INTEGRATIONS?.slimfact.host &&
            modelValue.invoiceUuid &&
            modelValue.invoice
          "
          :model-value="modelValue.invoice"
          @click.stop
        />
      </div>
      <div class="col-span-12 md:col-span-6 text-center">
        <q-btn
          v-if="showApprovalButtons || showHandleCancelationButton"
          dense
          flat
          :rounded="false"
          @click.stop
          data-testid="booking-approval-button"
        >
          <q-avatar class="col-12">
            <q-icon name="i-mdi-more-horiz" size="md" />
          </q-avatar>
          <q-menu>
            <q-list>
              <q-item
                v-if="
                  showApprovalButtons &&
                  modelValue.status?.status !== BOOKING_STATUS.APPROVED
                "
                v-close-popup
                clickable
                class="bg-status-approved text-on-status-approved"
                @click="approve(modelValue)"
              >
                <q-item-section>
                  <q-item-label>
                    {{ lang.booking.replies.approve }}
                  </q-item-label>
                </q-item-section>
              </q-item>
              <q-item
                v-if="
                  showApprovalButtons &&
                  modelValue.status?.status !== BOOKING_STATUS.REJECTED
                "
                v-close-popup
                clickable
                class="bg-status-rejected text-on-status-rejected"
                @click="reject(modelValue)"
              >
                <q-item-section>
                  <q-item-label>
                    {{ lang.booking.replies.reject }}
                  </q-item-label>
                </q-item-section>
              </q-item>
              <q-item
                v-if="
                  showApprovalButtons &&
                  modelValue.status?.status !== BOOKING_STATUS.STANDBY
                "
                v-close-popup
                clickable
                class="bg-status-standby text-on-status-standby"
                @click="standby(modelValue)"
              >
                <q-item-section>
                  <q-item-label>
                    {{ lang.booking.replies.standby }}
                  </q-item-label>
                </q-item-section>
              </q-item>
              <q-item
                v-if="showApprovalButtons"
                v-close-popup
                clickable
                @click="reply(modelValue)"
              >
                <q-item-section>
                  <q-item-label>
                    {{ lang.booking.replies.reply }}
                  </q-item-label>
                </q-item-section>
              </q-item>
              <q-item
                v-if="showHandleCancelationButton"
                v-close-popup
                clickable
                @click="settleCancelation(modelValue)"
              >
                <q-item-section>
                  <q-item-label>
                    {{ lang.booking.replies.settleCancelation }}
                  </q-item-label>
                </q-item-section>
              </q-item>

              <q-item
                v-if="showEditButton"
                v-close-popup
                clickable
                @click="update(modelValue)"
              >
                <q-item-section>
                  <q-item-label>
                    {{ lang.edit }}
                  </q-item-label>
                </q-item-section>
              </q-item>

              <q-item
                v-if="showEditButton"
                v-close-popup
                class="text-icon-rejected"
                clickable
                @click="cancel(modelValue)"
              >
                <q-item-section>
                  <q-item-label>
                    {{ lang.cancel }}
                  </q-item-label>
                </q-item-section>
              </q-item>
            </q-list>
          </q-menu>
        </q-btn>
      </div>
    </div>
  </q-item-section>
</template>

<script lang="ts">
import type { Language } from '../../lang/index.js'
import Price from '../Price.vue'
export default {
  name: 'BookingItemContent'
}
const dateFormatter = (date: Date, locale: string) =>
  new Intl.DateTimeFormat(locale, {
    dateStyle: 'full',
    timeZone: 'UTC'
  }).format(date)

export const formatBookingDates = ({
  startDate,
  startTime,
  endDate,
  endTime,
  lang,
  locale
}: {
  startDate: string
  startTime: string
  endDate: string
  endTime: string
  lang: Language
  locale: string
}) => {
  return `${dateFormatter(new Date(startDate), locale)} ${startTime}
  ${lang.booking.until}
  ${dateFormatter(new Date(endDate), locale)} ${endTime}`
}
</script>

<script setup lang="ts">
import { useQuasar } from 'quasar'
import { computed } from 'vue'
import { useLang } from '../../lang/index.js'
import type { Booking } from '@petboarding/api/zod'
import { BOOKING_STATUS } from '@petboarding/tools/constants'
import { BOOKING_ICON, BOOKING_ICON_COLOR } from '../../configuration.js'
import { inkToken, statusToken } from '../../theme-tokens.js'
import type { StatusName } from '../../theme-tokens.js'
import { useConfiguration } from '../../configuration.js'
import InvoiceButton from '../InvoiceButton.vue'
export interface Props {
  modelValue: Booking
  showIcon?: boolean
  showApprovalButtons?: boolean
  showEditButton?: boolean
  showHandleCancelationButton?: boolean
  status?: 'arriving' | 'departing' | 'staying'
  showHistory?: boolean
  /**
   * A customer's row leads with when the stay is. The desk reads the service and its length ("Morning,
   * 32 days"); the person paying needs "Sat 12 Dec until Sun 20 Dec", which was only in the expanded
   * body.
   */
  showStayDates?: boolean
  /**
   * The note gets its own line instead of competing with the price for the row's tail. A customer
   * reads what the desk wrote about their stay ("Wash pet(s)", an allergy), so it may not be the
   * thing that truncates first.
   */
  stackNotes?: boolean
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
}>()

const lang = useLang()
const configuration = useConfiguration()

const $q = useQuasar()

/**
 * The status vocabulary, mapped onto the tone tokens ADR 005 defines. `canceledoutsideperiod` is
 * still a cancelation and `awaitingdownpayment` is still pending, so one meaning keeps one tone;
 * the label stays the specific word, because that is the word the desk reads.
 */
const STATUS_TONE: Record<string, StatusName> = {
  [BOOKING_STATUS.APPROVED]: 'approved',
  [BOOKING_STATUS.REJECTED]: 'rejected',
  [BOOKING_STATUS.CANCELED]: 'canceled',
  [BOOKING_STATUS.CANCELED_OUTSIDE_PERIOD]: 'canceled',
  [BOOKING_STATUS.PENDING]: 'pending',
  [BOOKING_STATUS.STANDBY]: 'standby',
  [BOOKING_STATUS.AWAITING_DOWNPAYMENT]: 'pending'
}

const statusName = computed(() => props.modelValue.status?.status)
const statusTone = computed(() =>
  statusName.value ? STATUS_TONE[statusName.value] : undefined
)
const statusColor = computed(() =>
  statusTone.value ? statusToken(statusTone.value) : null
)
const statusInk = computed(() =>
  statusTone.value ? inkToken(statusToken(statusTone.value)) : null
)
const statusLabel = computed(() =>
  statusName.value ? lang.value.booking.status[statusName.value] : ''
)

const petNames = computed(() =>
  (props.modelValue.pets || []).map((pet) => pet.name).join(', ')
)
const startTimeName = computed(() => props.modelValue.startTime?.name ?? '')

/** Short and unambiguous: "Dec 12, 2026 until Dec 20, 2026", dates only. */
const stayDates = computed(() => {
  const short = (value: string | undefined) =>
    value
      ? new Intl.DateTimeFormat($q.lang.isoName, {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          timeZone: 'UTC'
        }).format(new Date(value))
      : '-'
  return `${short(props.modelValue.startDate)} ${lang.value.booking.until} ${short(props.modelValue.endDate)}`
})

/**
 * What the desk must know, in one line: a blocking problem first, then the alerts, then what
 * somebody typed. The row keeps one accent, so only severity changes the colour.
 */
const noteText = computed(() => {
  const pieces: string[] = []
  if (props.modelValue.isDoubleBooked)
    pieces.push(
      `${lang.value.booking.messages.isDoubleBooked} ${lang.value.booking.messages.cancelDoubleBookings}`
    )
  else if (props.modelValue.overlapsWithUnavailablePeriod)
    pieces.push(lang.value.booking.messages.overlapsWithUnavailablePeriod)
  if (
    props.showHistory &&
    props.modelValue.statuses &&
    props.modelValue.statuses.length > 1 &&
    statusName.value === BOOKING_STATUS.PENDING
  )
    pieces.push(lang.value.booking.messages.bookingModified)
  if (hasAlerts.value) pieces.push(alertLabels.value)
  if (props.modelValue.comments) pieces.push(props.modelValue.comments)
  if (props.modelValue.services?.length)
    pieces.push(
      props.modelValue.services
        .map((service) => service.service?.name)
        .filter(Boolean)
        .join(', ')
    )
  return pieces.filter(Boolean).join(' · ')
})

const noteIcon = computed(() => {
  if (
    props.modelValue.isDoubleBooked ||
    props.modelValue.overlapsWithUnavailablePeriod
  )
    return 'i-mdi-alert'
  return hasAlerts.value ? 'i-mdi-medical-bag' : null
})

const noteMuted = computed(() =>
  props.modelValue.isDoubleBooked ||
  props.modelValue.overlapsWithUnavailablePeriod
    ? 'text-icon-rejected'
    : 'text-[var(--q-on-surface-variant)]'
)

const hasAlerts = computed(() =>
  props.modelValue.pets?.some((p) => p.alerts?.length)
)

const alertLabels = computed(() =>
  props.modelValue.pets
    ?.flatMap((p) => p.alerts || [])
    .map(
      (a) =>
        lang.value.pet.alerts[a.condition as keyof typeof lang.value.pet.alerts]
    )
    .join(', ')
)

const formatDates = (
  startDate: string,
  startTime: string,
  endDate: string,
  endTime: string
) => {
  return formatBookingDates({
    startDate,
    startTime,
    endDate,
    endTime,
    lang: lang.value,
    locale: $q.lang.isoName
  })
}

const update = (booking: Booking) => {
  const done = () => {
    //
  }
  emit('update', { data: booking, done })
}

const cancel = (booking: Booking) => {
  const done = () => {
    //
  }
  $q.dialog({
    message: lang.value.booking.messages.cancelationReason,
    cancel: true,
    prompt: {
      model: '',
      isValid: (val) => !!val,
      type: 'text'
    }
  }).onOk((input) => {
    emit('cancel', { data: { booking, reason: input }, done })
  })
}

const approve = (booking: Booking) =>
  emit('approve', {
    data: booking,
    done: () => {
      //
    }
  })
const reject = (booking: Booking) =>
  emit('reject', {
    data: booking,
    done: () => {
      //
    }
  })

const standby = (booking: Booking) =>
  emit('standby', {
    data: booking,
    done: () => {
      //
    }
  })
const reply = (booking: Booking) =>
  emit('reply', {
    data: booking,
    done: () => {
      //
    }
  })

const settleCancelation = (booking: Booking) =>
  emit('settleCancelation', {
    data: booking,
    done: () => {}
  })
</script>
