<script setup lang="ts">
import { computed } from 'vue'
import * as echarts from 'echarts'

const props = defineProps<{
  data: number[]
  labels: string[]
}>()

const chartOption = computed<echarts.EChartsCoreOption>(() => ({
  grid: {
    top: 20,
    left: 40,
    right: 15,
    bottom: 25,
  },
  tooltip: {
    trigger: 'axis',
    backgroundColor: 'rgba(10, 22, 48, 0.9)',
    borderColor: '#00d4ff',
    textStyle: { color: '#fff' },
    formatter: (params: unknown) => {
      const p = (params as { name: string; value: number }[])[0]
      return `${p.name}<br/><span style="color:#00d4ff;">水量：${p.value}m³</span>`
    },
  },
  xAxis: {
    type: 'category',
    data: props.labels,
    axisLine: { lineStyle: { color: 'rgba(0, 132, 255, 0.3)' } },
    axisLabel: { color: '#a8d8ff', fontSize: 10 },
    axisTick: { show: false },
  },
  yAxis: {
    type: 'value',
    splitLine: { lineStyle: { color: 'rgba(0, 132, 255, 0.15)' } },
    axisLabel: { color: '#a8d8ff', fontSize: 10 },
  },
  series: [
    {
      type: 'bar',
      barWidth: '40%',
      itemStyle: {
        color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
          { offset: 0, color: '#00d4ff' },
          { offset: 1, color: 'rgba(0, 132, 255, 0.2)' },
        ]),
        borderRadius: [2, 2, 0, 0],
      },
      data: props.data,
    },
  ],
}))
</script>

<template>
  <v-chart class="w-full h-full" :option="chartOption" autoresize />
</template>
