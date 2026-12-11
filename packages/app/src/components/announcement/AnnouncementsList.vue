<template>
  <q-list>
    <!-- The list's own title reads as a section title, not as a caption: the body below it is
         larger than a `header` label, which inverted the hierarchy on the landing page. -->
    <q-item-label v-if="!hideTitle" class="announcements-list__title">
      {{ lang.announcement.title }}
    </q-item-label>
    <q-item v-for="(announcement, index) in modelValue" :key="index">
      <q-item-section avatar>
        <q-icon
          :name="icon[announcement.type]"
          :color="iconColor[announcement.type]"
        />
      </q-item-section>
      <q-item-section>
        <!-- An announcement's title is a title: `overline` renders it at label scale with wide
             tracking, so the heading sat smaller than its own message. -->
        <q-item-label class="announcements-list__item-title">
          {{ announcement.title }}
        </q-item-label>
        <!-- The four types say which one they are in words: priority and urgent share a red, so
             the colour alone cannot tell a person which announcement interrupts them. -->
        <q-item-label class="announcement-type">
          {{ lang.announcement.type[announcement.type] }}
        </q-item-label>
        <q-item-label class="announcement-message">
          {{ announcement.message }}
        </q-item-label>
      </q-item-section>
      <q-item-section side>
        <q-btn
          v-if="showEditButton || showDeleteButton"
          icon="i-mdi-more-vert"
          flat
          :aria-label="`${lang.moreOptions} — ${announcement.title}`"
        >
          <q-menu>
            <q-list>
              <q-item
                v-if="showEditButton"
                v-close-popup
                clickable
                data-testid="edit-button"
                @click="emit('update', { data: announcement })"
              >
                <q-item-section>
                  <q-item-label>
                    {{ lang.update }}
                  </q-item-label>
                </q-item-section>
              </q-item>
              <q-item
                v-if="showDeleteButton"
                v-close-popup
                clickable
                data-testid="delete-button"
                @click="emit('delete', { data: announcement })"
              >
                <q-item-section>
                  <q-item-label class="text-red">
                    {{ lang.delete }}
                  </q-item-label>
                </q-item-section>
              </q-item>
            </q-list>
          </q-menu>
        </q-btn>
      </q-item-section>
    </q-item>
  </q-list>
</template>

<script lang="ts">
export default {
  name: 'AnnouncementsList'
}
</script>

<style scoped>
.announcements-list__title {
  font: var(--q-title-medium, 500 15px/1.3 inherit);
  color: var(--q-on-surface);
}

.announcement-type {
  font: var(--q-label-small, 500 11px/1.4 inherit);
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--q-on-surface-variant, currentColor);
}

.announcements-list__item-title {
  font: var(--q-title-medium, 500 15px/1.3 inherit);
  color: var(--q-on-surface);
}
/*
 * Quasar's `q-item__label` is nowrap+hidden and clipped long announcements. Unlayered
 * scoped CSS outranks the preset's layered list rules.
 */
.announcement-message {
  white-space: normal;
  overflow: visible;
  overflow-wrap: anywhere;
}
</style>

<script setup lang="ts">
import { useLang } from '../../lang/index.js'

export interface Announcement {
  title: string
  message: string
  type: 'general' | 'important' | 'priority' | 'urgent'
}

export interface Props {
  modelValue: Announcement[]
  /** A band above the list already carries the title; two would say it twice. */
  hideTitle?: boolean
  showEditButton?: boolean
  showDeleteButton?: boolean
}
defineProps<Props>()

const emit = defineEmits<{
  (
    e: 'update',
    {
      data,
      done
    }: {
      data: Announcement
      done?: (success?: boolean) => void
    }
  ): void
  (
    e: 'delete',
    {
      data,
      done
    }: {
      data: Announcement
      done?: (success?: boolean) => void
    }
  ): void
}>()

const lang = useLang()

const icon = {
  general: 'i-mdi-info',
  important: 'i-mdi-warning',
  priority: 'i-mdi-exclamation-thick',
  urgent: 'i-mdi-alert'
}
const iconColor = {
  general: 'blue',
  important: 'yellow',
  priority: 'red',
  urgent: 'red'
}
</script>
