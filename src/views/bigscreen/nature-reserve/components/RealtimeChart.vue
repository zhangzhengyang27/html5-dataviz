<script setup lang="ts">
import { computed } from 'vue'
import * as echarts from 'echarts'

interface ChartDataItem {
  name: string
  value: number
}

const props = defineProps<{
  data: ChartDataItem[]
  seriesData: number[]
}>()

const chartOption = computed<echarts.EChartsCoreOption>(() => ({
  grid: {
    top: 30,
    left: 40,
    right: 20,
    bottom: 30,
  },
  tooltip: {
    trigger: 'axis',
    backgroundColor: 'rgba(10, 22, 48, 0.9)',
    borderColor: '#00d4ff',
    textStyle: { color: '#fff' },
  },
  legend: {
    data: ['小时数据', '分数据'],
    right: 0,
    top: 0,
    textStyle: { color: '#a8d8ff', fontSize: 11 },
    itemWidth: 12,
    itemHeight: 8,
  },
  xAxis: {
    type: 'category',
    data: props.data.map((item) => item.name),
    axisLine: { lineStyle: { color: 'rgba(0, 132, 255, 0.3)' } },
    axisLabel: { color: '#a8d8ff', fontSize: 10 },
    axisTick: { show: false },
  },
  yAxis: {
    type: 'value',
    name: '单位：℃',
    nameTextStyle: { color: '#a8d8ff', fontSize: 10, padding: [0, 0, 0, -30] },
    splitLine: { lineStyle: { color: 'rgba(0, 132, 255, 0.15)' } },
    axisLabel: { color: '#a8d8ff', fontSize: 10 },
  },
  series: [
    {
      name: '小时数据',
      type: 'line',
      smooth: true,
      symbol: 'none',
      lineStyle: { color: '#00d4ff', width: 2 },
      areaStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: 'rgba(0, 212, 255, 0.4)' },
          { offset: 1, color: 'rgba(0, 212, 255, 0.05)' },
        ]),
      },
      data: props.seriesData,
    },
    {
      name: '分数据',
      type: 'line',
      smooth: true,
      symbol: 'none',
      lineStyle: { color: '#ffcc00', width: 2 },
      data: props.seriesData.map((v) => v + Math.random() * 20 - 10),
    },
  ],
}))
</script>

<template>
  <v-chart class="w-full h-full" :option="chartOption" autoresize />
</template>
