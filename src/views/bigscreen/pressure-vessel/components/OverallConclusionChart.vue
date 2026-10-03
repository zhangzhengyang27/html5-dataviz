<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'

const chartRef = ref<HTMLDivElement | null>(null)
let chartInstance: echarts.ECharts | null = null

const data = [
  { name: '1 级', value: 5031 },
  { name: '2 级', value: 20530 },
  { name: '3 级', value: 21337 },
  { name: '4 级', value: 654 },
  { name: '5 级', value: 21 },
  { name: '不合格', value: 149 },
  { name: '合格', value: 108718 },
  { name: '监督运行', value: 943 },
  { name: '其他', value: 58347 },
  { name: '停止运行', value: 87 },
  { name: '修理后复检', value: 26 },
  { name: '允许使用', value: 7124 },
  { name: '整改后使用', value: 73 },
]

const xData = data.map((item) => item.name)
const yData = data.map((item) => item.value)
const total = data.reduce((sum, item) => sum + item.value, 0)

onMounted(() => {
  if (!chartRef.value) return
  chartInstance = echarts.init(chartRef.value)

  const option: echarts.EChartsCoreOption = {
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'line', lineStyle: { opacity: 0 } },
      formatter: (params: unknown) => {
        const p = (params as Array<{ name: string; data: number }>)[0]
        return `${p.name}<br>数量：${p.data}<br>占比：${((p.data / total) * 100).toFixed(2)}%，总数:${total}`
      },
    },
    legend: { show: false },
    grid: {
      left: '0%',
      right: '0%',
      bottom: '5%',
      top: '19%',
      height: '85%',
      containLabel: true,
      z: 22,
    },
    xAxis: [
      {
        type: 'category',
        gridIndex: 0,
        data: xData,
        axisTick: { alignWithLabel: true },
        axisLine: { lineStyle: { color: '#0c3b71' } },
        axisLabel: {
          show: true,
          textStyle: { color: '#fff', fontSize: '14' },
          rotate: 40,
        },
      },
    ],
    yAxis: [
      {
        type: 'value',
        gridIndex: 0,
        splitLine: { show: false },
        axisTick: { show: false },
        min: 0,
        max: 120000,
        axisLine: { lineStyle: { color: '#0c3b71' } },
        axisLabel: {
          formatter: '{value} ',
          textStyle: { color: '#fff', fontSize: '14' },
        },
      },
      {
        type: 'value',
        gridIndex: 0,
        min: 0,
        max: 120000,
        splitNumber: 12,
        splitLine: { show: false },
        axisLine: { show: false },
        axisTick: { show: false },
        axisLabel: { show: false },
        splitArea: {
          show: true,
          areaStyle: {
            color: ['rgba(250,250,250,0.0)', 'rgba(250,250,250,0.05)'],
          },
        },
      },
    ],
    series: [
      {
        name: ' ',
        type: 'bar',
        barWidth: '30%',
        xAxisIndex: 0,
        yAxisIndex: 0,
        label: {
          show: true,
          position: 'top',
          textStyle: { color: '#fff' },
        },
        itemStyle: {
          barBorderRadius: 30,
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#00feff' },
            { offset: 0.5, color: '#027eff' },
            { offset: 1, color: '#0286ff' },
          ]),
        },
        data: yData,
        zlevel: 11,
      },
      {
        name: '背景',
        type: 'bar',
        barWidth: '50%',
        xAxisIndex: 0,
        yAxisIndex: 1,
        barGap: '-135%',
        data: Array(13).fill(120000),
        itemStyle: { color: 'rgba(255,255,255,0.1)' },
        zlevel: 9,
      },
    ],
  }

  chartInstance.setOption(option)

  const handleResize = () => chartInstance?.resize()
  window.addEventListener('resize', handleResize)

  onUnmounted(() => {
    window.removeEventListener('resize', handleResize)
    chartInstance?.dispose()
    chartInstance = null
  })
})
</script>

<template>
  <div ref="chartRef" class="w-full h-full" />
</template>
