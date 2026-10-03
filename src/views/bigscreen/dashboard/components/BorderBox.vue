<template>
  <DatavBorderBox :type="props.type">
    <slot />
  </DatavBorderBox>
</template>

<script setup lang="ts">
import DatavBorderBox from '@/components/datav/DatavBorderBox.vue'

const props = defineProps<{
  type: 12 | 13 | '12' | '13'
}>()
</script>
