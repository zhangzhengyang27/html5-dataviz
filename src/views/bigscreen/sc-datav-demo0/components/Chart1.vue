<template>
  <div ref="chartRef" class="demo0-chart"></div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import * as echarts from 'echarts'

const chartRef = ref<HTMLDivElement | null>(null)
let chart: echarts.ECharts | null = null

const colors = ['#ACA891', '#6E918C']

const data = Array.from({ length: 50 }, (_, k) => [
  `2025-06-${String(k).padStart(2, '0')}`,
  Math.round(Math.random() * 1000),
])
const dateList = data.map((item) => item[0] as string)
const valueList = data.map((item) => item[1] as number)

const initChart = () => {
  if (!chartRef.value) return

  chart = echarts.init(chartRef.value)

  chart.setOption({
    visualMap: [
      {
        show: false,
        type: 'continuous',
        seriesIndex: 0,
        min: 0,
        max: 400,
        color: colors,
      },
      {
        show: false,
        type: 'continuous',
        seriesIndex: 1,
        dimension: 0,
        min: 0,
        max: dateList.length - 1,
        color: colors,
      },
    ],
    title: [
      {
        left: 'center',
        top: 4,
        text: '全省',
        textStyle: { color: 'rgba(255, 255, 255, 0.6)', fontSize: 18 },
      },
      {
        top: '48%',
        left: 'center',
        text: '成都市',
        textStyle: { color: 'rgba(255, 255, 255, 0.6)', fontSize: 18 },
      },
    ],
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      textStyle: { color: '#fff', fontSize: 14 },
      backgroundColor: 'rgba(110,145,140,0.3)',
      borderColor: colors[1],
      borderWidth: 1,
      borderRadius: 8,
    },
    xAxis: [
      {
        axisLabel: { color: 'rgba(255, 255, 255, 0.6)', fontSize: 13 },
        data: dateList,
      },
      {
        axisLabel: { color: 'rgba(255, 255, 255, 0.6)', fontSize: 13 },
        data: dateList,
        gridIndex: 1,
      },
    ],
    yAxis: [
      {
        axisLabel: { color: 'rgba(255, 255, 255, 0.6)', fontSize: 13 },
        splitLine: { lineStyle: { color: 'rgba(255, 255, 255, 0.1)' } },
      },
      {
        axisLabel: { color: 'rgba(255, 255, 255, 0.6)', fontSize: 13 },
        splitLine: { lineStyle: { color: 'rgba(255, 255, 255, 0.1)' } },
        gridIndex: 1,
      },
    ],
    grid: [
      {
        outerBoundsMode: 'same',
        top: 28,
        left: 12,
        right: 12,
        bottom: '52%',
      },
      {
        outerBoundsMode: 'same',
        top: '52%',
        left: 12,
        right: 12,
        bottom: 8,
      },
    ],
    series: [
      {
        type: 'line',
        showSymbol: false,
        data: valueList,
      },
      {
        type: 'line',
        showSymbol: false,
        data: valueList,
        xAxisIndex: 1,
        yAxisIndex: 1,
      },
    ],
  })
}

const handleResize = () => {
  chart?.resize()
}

onMounted(() => {
  initChart()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  chart?.dispose()
})
</script>

<style scoped>
.demo0-chart {
  width: 100%;
  height: 100%;
  min-height: 0;
}
</style>
