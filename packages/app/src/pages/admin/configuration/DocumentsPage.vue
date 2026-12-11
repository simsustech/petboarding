<template>
  <!--
    The two documents the deployment publishes. It was a padded page of two expansion panels that
    rendered the fetched markdown inline — and that markdown carries its own `#` headings, so the
    route ended up with four h1s plus the shell's own: one page, five headings. A document is a row
    here; the rendered text has its own page (`/print/termsandconditions`, `/print/privacypolicy`),
    which is where it is read and where its headings are demoted under that page's h1.
  -->
  <q-page class="q-page--flush">
    <page-header
      :title="lang.document.title"
      :context="lang.configuration.title"
    />

    <page-state
      v-if="failed"
      state="error"
      :error="errorMessage"
      @retry="retry"
    />
    <page-state v-else-if="isLoading" state="loading" :rows="2" />

    <section-band v-else :title="lang.document.title" :count="documents.length">
      <q-list separator>
        <q-item v-for="document in documents" :key="document.key">
          <q-item-section avatar>
            <q-icon name="i-mdi-file-document-outline" />
          </q-item-section>
          <q-item-section>
            <q-item-label>{{ document.label }}</q-item-label>
            <!-- The row's state in a word: a document nobody has written yet says so, rather than
                 opening onto an empty sheet. -->
            <q-item-label
              v-if="!document.filledIn"
              class="text-[12.5px] text-[var(--q-on-surface-variant)]"
            >
              {{ lang.listPages.noResults }}
            </q-item-label>
          </q-item-section>
          <q-item-section side>
            <div class="row no-wrap items-center q-gutter-x-sm">
              <q-btn
                flat
                dense
                no-caps
                :to="document.readAt"
                :label="lang.open"
              />
              <q-btn
                flat
                dense
                no-caps
                color="primary"
                data-testid="edit-button"
                :label="lang.update"
                :aria-label="`${lang.update} — ${document.label}`"
                @click="openDocument(document.key)"
              />
            </div>
          </q-item-section>
        </q-item>
      </q-list>
    </section-band>
  </q-page>

  <responsive-dialog
    ref="termsAndConditionsDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="updateTermsAndConditions"
  >
    <q-input v-model="termsAndConditionsCopy" type="textarea" />
    <!-- A failed save is an inline sentence under the field, in the theme's error ink: the dialog
         stays open with what the person typed, so nothing is lost by the failure. -->
    <div v-if="saveError" class="q-mt-sm text-[12.5px] text-error">
      {{ saveError }}
    </div>
  </responsive-dialog>

  <responsive-dialog
    ref="privacyPolicyDialogRef"
    padding
    :icons="{ close: 'i-mdi-close' }"
    persistent
    @submit="updatePrivacyPolicy"
  >
    <q-input v-model="privacyPolicyCopy" type="textarea" />
    <div v-if="saveError" class="q-mt-sm text-[12.5px] text-error">
      {{ saveError }}
    </div>
  </responsive-dialog>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useLang } from '../../../lang/index.js'
import { ResponsiveDialog } from '@simsustech/quasar-components'
import {
  usePublicGetPrivacyPolicyQuery,
  usePublicGetTermsAndConditionsQuery
} from 'src/queries/public.js'
import {
  useAdminUpdatePrivacyPolicyMutation,
  useAdminUpdateTermsAndConditionsMutation
} from 'src/mutations/admin/document.js'

type DocumentKey = 'termsAndConditions' | 'privacyPolicy'

const lang = useLang()

const {
  termsAndConditions,
  refetch: executeTermsAndConditions,
  isLoading: termsAndConditionsLoading,
  error: termsAndConditionsError
} = usePublicGetTermsAndConditionsQuery()
const {
  privacyPolicy,
  refetch: executePrivacyPolicy,
  isLoading: privacyPolicyLoading,
  error: privacyPolicyError
} = usePublicGetPrivacyPolicyQuery()
const { mutateAsync: updateTermsAndConditionsMutation } =
  useAdminUpdateTermsAndConditionsMutation()
const { mutateAsync: updatePrivacyPolicyMutation } =
  useAdminUpdatePrivacyPolicyMutation()

// Either document failing means the page cannot say what is published, so it says so once.
const isLoading = computed(
  () => termsAndConditionsLoading.value || privacyPolicyLoading.value
)
const failed = computed(
  () =>
    termsAndConditionsError.value !== null || privacyPolicyError.value !== null
)
const errorMessage = computed(
  () =>
    (termsAndConditionsError.value as Error | null)?.message ??
    (privacyPolicyError.value as Error | null)?.message ??
    undefined
)

const documents = computed(() => [
  {
    key: 'termsAndConditions' as DocumentKey,
    label: lang.value.termsAndConditions,
    filledIn: Boolean(termsAndConditions.value),
    readAt: '/print/termsandconditions'
  },
  {
    key: 'privacyPolicy' as DocumentKey,
    label: lang.value.privacyPolicy,
    filledIn: Boolean(privacyPolicy.value),
    readAt: '/print/privacypolicy'
  }
])

const retry = () => {
  executeTermsAndConditions()
  executePrivacyPolicy()
}

onMounted(retry)

const termsAndConditionsCopy = ref<string>()
const termsAndConditionsDialogRef = ref<typeof ResponsiveDialog>()
const privacyPolicyCopy = ref<string>()
const privacyPolicyDialogRef = ref<typeof ResponsiveDialog>()
/** One line under the open dialog's field; cleared when the next dialog opens. */
const saveError = ref<string>()

const openDocument = (key: DocumentKey) => {
  saveError.value = undefined
  if (key === 'termsAndConditions') {
    termsAndConditionsCopy.value = termsAndConditions.value ?? ''
    termsAndConditionsDialogRef.value?.functions.open()
    return
  }
  privacyPolicyCopy.value = privacyPolicy.value ?? ''
  privacyPolicyDialogRef.value?.functions.open()
}

const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : String(error)

const updateTermsAndConditions = async ({
  done
}: {
  done: (success?: boolean) => void
}) => {
  try {
    await updateTermsAndConditionsMutation({
      content: termsAndConditionsCopy.value ?? ''
    })
    await executeTermsAndConditions()
    saveError.value = undefined
    done()
  } catch (e) {
    saveError.value = messageOf(e)
    done(false)
  }
}

const updatePrivacyPolicy = async ({
  done
}: {
  done: (success?: boolean) => void
}) => {
  try {
    await updatePrivacyPolicyMutation({
      content: privacyPolicyCopy.value ?? ''
    })
    await executePrivacyPolicy()
    saveError.value = undefined
    done()
  } catch (e) {
    saveError.value = messageOf(e)
    done(false)
  }
}
</script>
