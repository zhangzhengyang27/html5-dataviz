<script setup lang="ts">
import { computed } from 'vue'

interface BarDataItem {
  name: string
  value: number
}

const props = defineProps<{
  data: BarDataItem[]
  type: number // 1 for 派件, 2 for 寄件
}>()
const option = computed(() => {
const yMax = Math.max(...props.data.map((item) => item.value))
const dataShadow = Array(10).fill(yMax * 2)

const xData =
  props.type === 1
    ? ['入库件', '在库件', '出库件', '退签件', '丢失件']
    : ['入库件', '在库件', '出库件', '丢失件', '撤销件']

const seriesData =
  props.type === 1
    ? [
        {
          type: 'bar' as const,
          barWidth: 20,
          xAxisIndex: 2,
          tooltip: { show: false },
          itemStyle: { color: 'rgba(14, 148, 235, 0.102)' },
          data: dataShadow,
          animation: false,
        },
        {
          name: '入库件',
          type: 'bar' as const,
          barGap: '-100%',
          barWidth: '40%',
          xAxisIndex: 1,
          itemStyle: { color: '#0e94eb' },
          data: [props.data[0], 0, 0, 0, 0],
        },
        {
          name: '滞留件',
          type: 'bar' as const,
          stack: '在库件',
          xAxisIndex: 1,
          itemStyle: { color: 'rgba(239,176,19,.9)' },
          data: [0, props.data[1], 0, 0, 0],
        },
        {
          name: '丢失件',
          type: 'bar' as const,
          xAxisIndex: 1,
          itemStyle: { color: 'rgba(239,176,19,0.4)' },
          data: [0, 0, 0, 0, props.data[2]],
        },
        {
          name: '正常件',
          type: 'bar' as const,
          stack: '在库件',
          xAxisIndex: 1,
          itemStyle: { color: 'rgba(239,176,19,0.3)' },
          data: [0, props.data[3], 0, 0, 0],
        },
        {
          name: '派送件',
          type: 'bar' as const,
          stack: '出库件',
          xAxisIndex: 1,
          itemStyle: { color: 'rgba(196,64,239,0.8)' },
          data: [0, 0, props.data[4], 0, 0],
        },
        {
          name: '自提件',
          type: 'bar' as const,
          stack: '出库件',
          xAxisIndex: 1,
          itemStyle: { color: 'rgba(196,64,239,0.4)' },
          data: [0, 0, props.data[5], 0, 0],
        },
        {
          name: '退签件',
          type: 'bar' as const,
          xAxisIndex: 1,
          itemStyle: { color: 'rgba(219,44,44,0.8)' },
          data: [0, 0, 0, props.data[6], 0],
        },
      ]
    : [
        {
          type: 'bar' as const,
          barWidth: 20,
          xAxisIndex: 2,
          tooltip: { show: false },
          itemStyle: { color: 'rgba(14, 148, 235, 0.102)' },
          data: dataShadow,
          animation: false,
        },
        {
          name: '入库件',
          type: 'bar' as const,
          barGap: '-100%',
          barWidth: '40%',
          xAxisIndex: 1,
          itemStyle: { color: '#0e94eb' },
          data: [props.data[0], 0, 0, 0, 0],
        },
        {
          name: '正常件',
          type: 'bar' as const,
          stack: '在库件',
          xAxisIndex: 1,
          itemStyle: { color: 'rgba(239,176,19,.9)' },
          data: [0, props.data[5], 0, 0, 0],
        },
        {
          name: '丢失件',
          type: 'bar' as const,
          xAxisIndex: 1,
          itemStyle: { color: 'rgba(239,176,19,.9)' },
          data: [0, 0, 0, props.data[1], 0],
        },
        {
          name: '滞留件',
          type: 'bar' as const,
          stack: '在库件',
          xAxisIndex: 1,
          itemStyle: { color: 'rgba(239,176,19,0.4)' },
          data: [0, props.data[2], 0, 0, 0],
        },
        {
          name: '撤销件',
          type: 'bar' as const,
          xAxisIndex: 1,
          itemStyle: { color: 'rgba(239,176,19,0.3)' },
          data: [0, 0, 0, 0, props.data[3]],
        },
        {
          name: '出库件',
          type: 'bar' as const,
          stack: '退签件',
          xAxisIndex: 1,
          itemStyle: { color: 'rgba(196,64,239,0.8)' },
          data: [0, 0, props.data[4], 0, 0],
        },
      ]
  return {
    grid: {
      top: '10%',
      containLabel: true,
    },
    tooltip: { show: true },
    xAxis: [
      {
        type: 'category',
        show: false,
        data: xData,
        axisLabel: { color: '#fff' },
      },
      {
        type: 'category',
        position: 'bottom',
        data: xData,
        boundaryGap: true,
        axisTick: { show: false },
        axisLine: { show: false },
        axisLabel: { color: '#fff' },
      },
      {
        show: false,
        data: dataShadow,
        axisLabel: { color: '#fff' },
        axisTick: { show: false },
        axisLine: { show: false },
        z: 10,
      },
    ],
    yAxis: [
      {
        show: true,
        splitLine: { show: false, lineStyle: { color: '#0e94eb' } },
        axisTick: { show: false },
        axisLine: { show: false },
        axisLabel: { show: true, color: '#0e94eb' },
      },
      {
        show: false,
        type: 'value',
        nameTextStyle: { color: '#0e94eb' },
        axisLabel: { color: '#0e94eb' },
        splitLine: { show: false },
        axisLine: { show: false },
        axisTick: { show: false },
      },
      {
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { color: '#999' },
      },
    ],
    series: seriesData,
  }
})
</script>

<template>
  <div class="h-full w-full">
    <v-chart class="h-full w-full" :option="option" autoresize />
  </div>
</template>
