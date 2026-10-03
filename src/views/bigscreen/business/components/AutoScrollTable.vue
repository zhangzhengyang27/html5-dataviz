<!--
  自动滚动表格组件 (AutoScrollTable Component)
  功能：展示一个支持自动滚动的表格，适用于数据可视化大屏展示大量数据
  此组件现为 DatavScrollTable 的页面级包装，保留原有 props 接口
-->
<template>
  <DatavScrollTable :config="config" @click="handleClick" />
</template>

<script setup lang="ts">
// @ts-nocheck
import type { ScrollTableConfig } from '@/types/datav'
import DatavScrollTable from '@/components/datav/DatavScrollTable.vue'

interface ClickPayload {
  row: string[]
  ceil: string
  rowIndex: number
  columnIndex: number
}

defineProps<{
  config?: ScrollTableConfig
}>()

const emit = defineEmits<{
  click: [payload: ClickPayload]
}>()

const handleClick = (payload: ClickPayload) => {
  emit('click', payload)
}
</script>
