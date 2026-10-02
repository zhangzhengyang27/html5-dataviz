<template>
  <DatavSvgIcon :name="props.name" />
</template>

<script setup lang="ts">
import DatavSvgIcon from '@/components/datav/DatavSvgIcon.vue'
import type { IconName } from '@/types/datavDashboard'

const props = defineProps<{
  name: IconName
}>()
</script>
