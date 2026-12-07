<template>
  <DatavVirtualScroll :row-height="50" :column="columns" :data="list" class="demo0-table" />
</template>

<script setup lang="ts">
import DatavVirtualScroll, { type ScrollColumn } from '@/components/datav/DatavVirtualScroll.vue'

const columns: ScrollColumn[] = [
  { title: '', dataIndex: 'value1' },
  { title: '类型', dataIndex: 'value2' },
  { title: '数量(万)', dataIndex: 'value3', align: 'right' },
  { title: '贸易值(万元)', dataIndex: 'value4', align: 'right' },
]

const list = Array.from({ length: 100 }, (_, k) => ({
  value1: `${k + 1}`,
  value2: `类型${k + 1}`,
  value3: (Math.random() * 100).toFixed(2),
  value4: (Math.random() * 1000).toFixed(2),
}))
</script>

<style scoped>
.demo0-table {
  width: 100%;
  height: 100%;
}
</style>
