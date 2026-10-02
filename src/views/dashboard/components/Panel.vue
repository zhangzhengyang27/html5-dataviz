<template>
  <DatavPanel :title="props.title" :icon="props.icon" :border-box="BorderBox">
    <slot />
  </DatavPanel>
</template>

<script setup lang="ts">
defineOptions({ name: 'BdpPanel' })

import DatavPanel from '@/components/datav/DatavPanel.vue'
import BorderBox from './BorderBox.vue'

const props = defineProps<{
  title: string
  icon?: string
}>()
</script>
