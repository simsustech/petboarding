<template>
  <q-icon :name="'img:' + icon" :size="props.size" :alt="props.alt" />
</template>

<script lang="ts">
export default {
  name: 'PetboardingIcon'
}
</script>

<script lang="ts" setup>
import icon from '../assets/logo.svg'

/** `sm` in the rail's footer, larger where the mark stands on its own. The size every caller
 *  already passed was ignored, so the rail's brand line rendered a 0px image. */
const props = withDefaults(defineProps<{ size?: string; alt?: string }>(), {
  size: '20px',
  alt: 'Petboarding'
})
</script>
