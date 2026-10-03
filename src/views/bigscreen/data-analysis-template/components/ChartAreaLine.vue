<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'

const chartRef = ref<HTMLElement | null>(null)
let chartInstance: echarts.ECharts | null = null

function initChart() {
  if (!chartRef.value) return

  chartInstance = echarts.init(chartRef.value)

  const option: echarts.EChartsCoreOption = {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
    },
    grid: {
      left: '0',
      top: '30',
      right: '10',
      bottom: '-20',
      containLabel: true,
    },
    legend: {
      data: ['字段1', '字段2'],
      right: 'center',
      top: 0,
      textStyle: { color: '#fff' },
      itemWidth: 12,
      itemHeight: 10,
    },
    xAxis: [
      {
        type: 'category',
        boundaryGap: false,
        axisLabel: {
          rotate: -90,
          textStyle: { color: 'rgba(255,255,255,.6)', fontSize: 14 },
        },
        axisLine: { lineStyle: { color: 'rgba(255,255,255,.1)' } },
        data: [
          '17年3月',
          '17年6月',
          '17年9月',
          '17年12月',
          '18年3月',
          '18年6月',
          '18年9月',
          '18年12月',
          '19年3月',
          '19年6月',
          '19年9月',
          '19年12月',
        ],
      },
      {
        axisPointer: { show: false },
        axisLine: { show: false },
        position: 'bottom',
        offset: 20,
      },
    ],
    yAxis: [
      {
        type: 'value',
        axisTick: { show: false },
        axisLine: { lineStyle: { color: 'rgba(255,255,255,.1)' } },
        axisLabel: {
          formatter: '{value} %',
          textStyle: { color: 'rgba(255,255,255,.6)', fontSize: 14 },
        },
        splitLine: { lineStyle: { color: 'rgba(255,255,255,.1)' } },
      },
    ],
    series: [
      {
        name: '字段1',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 5,
        showSymbol: false,
        lineStyle: { color: 'rgba(228, 228, 126, 1)', width: 2 },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(228, 228, 126, .2)' },
            { offset: 1, color: 'rgba(228, 228, 126, 0)' },
          ]),
          shadowColor: 'rgba(0, 0, 0, 0.1)',
        },
        itemStyle: {
          color: 'rgba(228, 228, 126, 1)',
          borderColor: 'rgba(228, 228, 126, .1)',
          borderWidth: 12,
        },
        data: [12.5, 14.4, 16.1, 14.9, 20.1, 17.2, 17.0, 13.42, 20.12, 18.94, 17.27, 16.1],
      },
      {
        name: '字段2',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 5,
        showSymbol: false,
        lineStyle: { color: 'rgba(255, 128, 128, 1)', width: 2 },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(255, 128, 128,.2)' },
            { offset: 1, color: 'rgba(255, 128, 128, 0)' },
          ]),
          shadowColor: 'rgba(0, 0, 0, 0.1)',
        },
        itemStyle: {
          color: 'rgba(255, 128, 128, 1)',
          borderColor: 'rgba(255, 128, 128, .1)',
          borderWidth: 12,
        },
        data: [-6.4, 0.1, 6.6, 11.2, 42.1, 26.0, 20.2, 18.31, 21.59, 24.42, 34.03, 32.9],
      },
    ],
  }

  chartInstance.setOption(option)
}

function handleResize() {
  chartInstance?.resize()
}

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
