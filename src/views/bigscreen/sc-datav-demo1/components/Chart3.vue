<script setup lang="ts">
import { h } from 'vue'
import DatavVirtualScroll from '@/components/datav/DatavVirtualScroll.vue'
import cityData from '../data/cityData'

const keys = Object.keys(cityData)

const values = keys.map(() => Math.random() * 100)

const data = keys.map((key, index) => {
  const value4 = values[index]
  return {
    value1: key,
    value2: `ZL${Math.round(Math.random() * 10000000)}`,
    value3: (Math.random() * 1000).toLocaleString('zh-CN', {
      maximumFractionDigits: 2,
    }),
    value4,
  }
})

const column = [
  { title: '省份', dataIndex: 'value1', noScroll: true },
  { title: '专利编号', dataIndex: 'value2', align: 'center' as const, noScroll: true },
  { title: '处罚金额', dataIndex: 'value3', align: 'right' as const, noScroll: true },
  {
    title: '同比百分比',
    dataIndex: 'value4',
    align: 'right' as const,
    noScroll: true,
    render: (index: number) => {
      const value = data[index % data.length].value4 as number
      const color = value > 90 ? '#fbdf88' : value > 60 ? '#ffa800' : '#ea580c'
      return h(
        'span',
        { style: { color } },
        value.toLocaleString('zh-CN', { maximumFractionDigits: 2 }).concat('%')
      )
    },
  },
]
</script>

<template>
  <DatavVirtualScroll
    theme="light"
    :gap="2"
    :row-height="50"
    :styles="{
      header: { color: 'rgba(0, 0, 0, 0.6)' },
      body: { color: '#000000' },
    }"
    :column="column"
    :data="data"
  />
</template>
