<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'
import * as echarts from 'echarts'

interface PieDataItem {
  name: string
  value: number
  percent: string
}

const props = defineProps<{
  data: PieDataItem[]
}>()

const chartRef = ref<HTMLElement | null>(null)
let chartInstance: echarts.ECharts | null = null

const startColor = [
  '#0e94eb',
  '#c440ef',
  '#efb013',
  '#2fda07',
  '#d8ef13',
  '#2e4af8',
  '#0eebc4',
  '#f129b1',
  '#17defc',
  '#f86363',
]
const borderStartColor = [
  '#0077c5',
  '#a819d7',
  '#c99002',
  '#24bc00',
  '#b6cb04',
  '#112ee2',
  '#00bd9c',
  '#ce078f',
  '#00b2cd',
  '#ec3c3c',
]

function initChart() {
  if (!chartRef.value) return

  chartInstance = echarts.init(chartRef.value)

  const realData = props.data.map((item, index) => ({
    ...item,
    itemStyle: {
      color: {
        type: 'linear',
        x: 0,
        y: 0,
        x2: 0,
        y2: 1,
        colorStops: [
          { offset: 0, color: startColor[index] },
          { offset: 1, color: startColor[index] },
        ],
      },
    },
  }))

  const borderData = props.data.map((item, index) => ({
    ...item,
    itemStyle: {
      color: {
        type: 'linear',
        x: 0,
        y: 0,
        x2: 0,
        y2: 1,
        colorStops: [
          { offset: 0, color: borderStartColor[index] },
          { offset: 1, color: borderStartColor[index] },
        ],
      },
    },
  }))

  const option: echarts.EChartsCoreOption = {
    tooltip: {
      trigger: 'item',
      confine: true,
      formatter: '{a} <br/>{b}: {c} ({d}%)',
    },
    series: [
      {
        radius: ['50%', '85%'],
        center: ['50%', '50%'],
        type: 'pie',
        label: { show: false },
        labelLine: { show: false },
        name: '派件入库量占比内容',
        data: realData,
      },
      {
        radius: ['45%', '50%'],
        center: ['50%', '50%'],
        type: 'pie',
        label: { show: false },
        labelLine: { show: false },
        animation: false,
        tooltip: { show: false },
        data: borderData,
      },
    ],
  }

  chartInstance.setOption(option)
}

function handleResize() {
  chartInstance?.resize()
}

watch(
  () => props.data,
  () => {
    if (chartInstance) {
      chartInstance.clear()
      initChart()
    }
  },
  { deep: true }
)

onMounted(() => {
  initChart()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  chartInstance?.dispose()
  chartInstance = null
})
</script>

<template>
  <div ref="chartRef" class="w-full h-full" />
</template>
