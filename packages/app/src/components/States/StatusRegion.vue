<template>
  <div class="status-region sr-only" role="status" aria-live="polite">
    {{ message }}
  </div>
</template>

<script setup lang="ts">
interface Props {
  message: string
}

defineProps<Props>()
</script>
