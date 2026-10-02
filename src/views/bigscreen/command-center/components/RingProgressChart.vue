<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'
import * as echarts from 'echarts'

const props = defineProps<{
  title: string
  value: number
  max: number
  unit: string
}>()

const chartRef = ref<HTMLElement>()
let chart: echarts.ECharts | null = null

function getOption(title: string, value: number, max: number, unit: string): echarts.EChartsOption {
  const percent = max > 0 ? (value / max) * 100 : 0
  const displayValue = unit === '%' ? value : value
  const displayText = unit === '%' ? `${displayValue}%` : `${displayValue}${unit}`
  const remaining = unit === '%' ? 100 - value : max - value

  return {
    title: {
      text: title,
      subtext: displayText,
      x: 'center',
      y: 'center',
      itemGap: 5,
      textStyle: {
        color: '#B7E1FF',
        fontWeight: 'normal',
        fontSize: 12,
      },
      subtextStyle: {
        color: '#B7E1FF',
        fontWeight: 'bolder',
        fontSize: 14,
      },
    },
    series: [
      {
        type: 'pie',
        center: ['50%', '50%'],
        radius: ['65%', '78%'],
        tooltip: { show: false },
        data: [
          {
            name: '达成率',
            value: value,
            itemStyle: { color: 'rgba(0,153,255,0.8)' },
            hoverAnimation: false,
            label: { show: false },
            labelLine: { show: false },
          },
          {
            name: '剩余',
            value: remaining,
            itemStyle: { color: 'rgba(0,153,255,0.1)' },
            hoverAnimation: false,
            label: { show: false },
            labelLine: { show: false },
          },
        ],
      },
      {
        type: 'pie',
        center: ['50%', '50%'],
        radius: ['82%', '85%'],
        hoverAnimation: false,
        data: [
          {
            value: 100,
            itemStyle: { color: 'rgba(0,153,255,0.3)' },
            label: { show: false },
            labelLine: { show: false },
          },
        ],
      },
      {
        type: 'pie',
        center: ['50%', '50%'],
        radius: ['60%', '62%'],
        hoverAnimation: false,
        data: [
          {
            value: 100,
            itemStyle: { color: 'rgba(0,153,255,0.3)' },
            label: { show: false },
            labelLine: { show: false },
          },
        ],
      },
    ],
  }
}

onMounted(() => {
  if (!chartRef.value) return
  chart = echarts.init(chartRef.value)
  chart.setOption(getOption(props.title, props.value, props.max, props.unit))
})

watch(
  () => [props.title, props.value, props.max, props.unit],
  () => {
    chart?.setOption(getOption(props.title, props.value, props.max, props.unit), true)
  }
)

onUnmounted(() => {
  chart?.dispose()
})
</script>

<template>
  <div ref="chartRef" class="w-full h-full" />
</template>
