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
      top: '20%',
      right: '50',
      bottom: '20',
      left: '30',
    },
    legend: {
      data: ['字段1', '字段2', '字段3', '字段4', '字段5', '字段6'],
      right: 'center',
      width: '100%',
      textStyle: { color: '#fff' },
      itemWidth: 12,
      itemHeight: 10,
    },
    xAxis: [
      {
        type: 'category',
        data: ['2016', '2017', '2018', '2019'],
        axisLine: { lineStyle: { color: 'rgba(255,255,255,.1)' } },
        axisLabel: {
          textStyle: { color: 'rgba(255,255,255,.7)', fontSize: '14' },
        },
      },
    ],
    yAxis: [
      {
        type: 'value',
        name: '单位万',
        axisTick: { show: false },
        splitLine: { show: false },
        axisLabel: { show: true, fontSize: 14, color: 'rgba(255,255,255,.6)' },
        axisLine: { lineStyle: { color: 'rgba(255,255,255,.1)' } },
      },
      {
        type: 'value',
        name: '增速',
        show: true,
        axisLabel: {
          show: true,
          fontSize: 14,
          formatter: '{value} %',
          color: 'rgba(255,255,255,.6)',
        },
        axisTick: { show: false },
        axisLine: { lineStyle: { color: 'rgba(255,255,255,.1)' } },
        splitLine: { show: true, lineStyle: { color: 'rgba(255,255,255,.1)' } },
      },
    ],
    series: [
      {
        name: '字段1',
        type: 'bar',
        data: [36.6, 38.8, 40.84, 41.6],
        barWidth: '15%',
        itemStyle: {
          borderRadius: 15,
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#8bd46e' },
            { offset: 1, color: '#09bcb7' },
          ]),
        },
        barGap: '0.2',
      },
      {
        name: '字段2',
        type: 'bar',
        data: [14.8, 14.1, 15, 16.3],
        barWidth: '15%',
        itemStyle: {
          borderRadius: 15,
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#248ff7' },
            { offset: 1, color: '#6851f1' },
          ]),
        },
        barGap: '0.2',
      },
      {
        name: '字段3',
        type: 'bar',
        data: [9.2, 9.1, 9.85, 8.9],
        barWidth: '15%',
        itemStyle: {
          borderRadius: 15,
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#fccb05' },
            { offset: 1, color: '#f5804d' },
          ]),
        },
        barGap: '0.2',
      },
      {
        name: '字段4',
        type: 'line',
        smooth: true,
        yAxisIndex: 1,
        data: [0, 6.01, 5.26, 1.48],
        lineStyle: { width: 2 },
        itemStyle: { color: '#86d370' },
      },
      {
        name: '字段5',
        type: 'line',
        yAxisIndex: 1,
        data: [0, -4.73, 6.38, 8.67],
        lineStyle: { width: 2 },
        itemStyle: { color: '#3496f8' },
        smooth: true,
      },
      {
        name: '字段6',
        type: 'line',
        yAxisIndex: 1,
        data: [0, -1.09, 8.24, -9.64],
        lineStyle: { width: 2 },
        itemStyle: { color: '#fbc30d' },
        smooth: true,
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
