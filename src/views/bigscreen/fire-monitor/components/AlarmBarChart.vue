<template>
  <div ref="chartRef" class="w-full h-full"></div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'

const chartRef = ref<HTMLElement | null>(null)
let chartInstance: echarts.ECharts | null = null

const initChart = () => {
  if (!chartRef.value) return

  chartInstance = echarts.init(chartRef.value)

  const option: echarts.EChartsCoreOption = {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
    },
    grid: {
      left: '0%',
      top: '10px',
      right: '0%',
      bottom: '4%',
      containLabel: true,
    },
    xAxis: [
      {
        type: 'category',
        data: ['做饭', '误报', '粉尘', '其它'],
        axisLine: { show: true, lineStyle: { color: 'rgba(255,255,255,.1)' } },
        axisLabel: { color: 'rgba(255,255,255,.6)', fontSize: 12 },
      },
    ],
    yAxis: [
      {
        type: 'value',
        axisLine: { show: true, lineStyle: { color: 'rgba(255,255,255,.1)' } },
        axisLabel: { color: 'rgba(255,255,255,.6)', fontSize: 12 },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,.05)' } },
      },
    ],
    series: [
      {
        name: '数量',
        type: 'bar',
        barWidth: '40%',
        data: [120, 200, 150, 80],
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#00d4ff' },
            { offset: 1, color: '#0066cc' },
          ]),
        },
      },
    ],
  }

  chartInstance.setOption(option)
}

const handleResize = () => {
  chartInstance?.resize()
}

onMounted(() => {
  initChart()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  chartInstance?.dispose()
})
</script>
