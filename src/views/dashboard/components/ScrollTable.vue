<template>
  <DatavScrollTable :config="tableConfig" />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import DatavScrollTable from '@/components/datav/DatavScrollTable.vue'

const props = defineProps<{
  config: {
    header: string[]
    data: string[][]
    index?: boolean
    columnWidth?: number[]
  }
}>()

const tableConfig = computed(() => ({
  ...props.config,
  autoPlay: false,
  rowNum: props.config.data.length || 5,
  headerBGC: 'rgba(15,19,37,0.8)',
  oddRowBGC: 'transparent',
  evenRowBGC: 'rgba(23,28,51,0.5)',
  headerFontSize: 13,
  columnFontSize: 13,
  align: new Array(props.config.header.length).fill('center'),
}))
</script>

<style scoped>
:deep(.colorGrass) {
  color: #33cea0;
}
:deep(.colorRed) {
  color: #ff5722;
}
</style>
