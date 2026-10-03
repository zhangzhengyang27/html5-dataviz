<template>
  <DatavDecorations :type="props.type" :reverse="props.reverse" />
</template>

<script setup lang="ts">
defineOptions({ name: 'BdpDecorations' })

import DatavDecorations from '@/components/datav/DatavDecorations.vue'

const props = withDefaults(
  defineProps<{
    type: 1 | 2 | 3 | 6 | 8 | 10 | '1' | '2' | '3' | '6' | '8' | '10'
    reverse?: boolean
  }>(),
  { reverse: false }
)
</script>
