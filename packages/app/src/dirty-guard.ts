import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'
import { useQuasar } from 'quasar'
import { useLang } from './lang/index.js'

/**
 * A dialog closed with typed-but-unsaved values asks first. The kit's `ResponsiveDialog` owns its
 * close button and emits nothing from it, so the guard catches the close click in the capture
 * phase and asks before letting it through. Everything that is not this form's own dialog is
 * ignored, and a form that was never touched is never asked.
 */
const serialise = (value: unknown) => {
  try {
    return JSON.stringify(value)
  } catch {
    return ''
  }
}

const closeButton = (target: EventTarget | null): HTMLButtonElement | null => {
  if (!(target instanceof Element)) return null
  const button = target.closest('button')
  if (!button || !button.classList.contains('q-btn--round')) return null
  const icon = button.querySelector('.q-icon')
  if (!icon) return null
  const name = `${icon.getAttribute('class') ?? ''} ${icon.getAttribute('name') ?? ''} ${icon.textContent ?? ''}`
  return /(^|[\s-])(i-mdi-close|close)([\s-]|$)/.test(name)
    ? (button as HTMLButtonElement)
    : null
}

export const useDirtyGuard = (
  modelValue: Ref<unknown>,
  formRef: Ref<unknown>
) => {
  const $q = useQuasar()
  const lang = useLang()
  const baseline = ref(serialise(modelValue.value))

  const markClean = () => {
    baseline.value = serialise(modelValue.value)
  }

  const onClick = (event: MouseEvent) => {
    const button = closeButton(event.target)
    if (!button) return
    const dialog = button.closest('.q-dialog')
    const form = (formRef.value as { $el?: unknown } | undefined)?.$el
    if (!dialog || !(form instanceof Element) || !dialog.contains(form)) return
    if (serialise(modelValue.value) === baseline.value) return

    event.preventDefault()
    event.stopImmediatePropagation()
    $q.dialog({
      title: lang.value.announce.discardTitle,
      message: lang.value.announce.discardBody,
      cancel: { label: lang.value.announce.keepEditing, flat: true },
      persistent: true,
      ok: { label: lang.value.announce.discard, color: 'negative' }
    }).onOk(() => {
      // The confirmation is what makes the close clean; the replayed click passes the guard.
      markClean()
      button.click()
    })
  }

  onMounted(() => document.addEventListener('click', onClick, true))
  onBeforeUnmount(() => document.removeEventListener('click', onClick, true))

  return { markClean }
}
