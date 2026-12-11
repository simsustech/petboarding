import { nextTick, ref } from 'vue'

/**
 * One polite live region for the whole shell. Pages call `announce()` after a write or when a
 * list's count changes; MainLayout renders it once. The message is cleared first so the same text
 * twice is still spoken: an `aria-live` region only announces a change in its text.
 */
export const announcement = ref('')

export const announce = async (message: string) => {
  announcement.value = ''
  await nextTick()
  announcement.value = message
}

export const useAnnounce = () => ({ announcement, announce })
