<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'

const chartRef = ref<HTMLDivElement | null>(null)
let chartInstance: echarts.ECharts | null = null

const excelJson = [
  { a: '2018年5月', b: '报废', c: 239 },
  { a: '2018年5月', b: '新增', c: 503 },
  { a: '2018年6月', b: '报废', c: 230 },
  { a: '2018年6月', b: '新增', c: 481 },
  { a: '2018年7月', b: '报废', c: 281 },
  { a: '2018年7月', b: '新增', c: 253 },
  { a: '2018年8月', b: '报废', c: 324 },
  { a: '2018年8月', b: '新增', c: 341 },
  { a: '2018年9月', b: '报废', c: 341 },
  { a: '2018年9月', b: '新增', c: 324 },
  { a: '2018年10月', b: '报废', c: 340 },
  { a: '2018年10月', b: '新增', c: 340 },
  { a: '2018年11月', b: '报废', c: 784 },
  { a: '2018年11月', b: '新增', c: 230 },
  { a: '2018年12月', b: '报废', c: 239 },
  { a: '2018年12月', b: '新增', c: 784 },
  { a: '2019年1月', b: '报废', c: 281 },
  { a: '2019年1月', b: '新增', c: 340 },
  { a: '2019年2月', b: '报废', c: 341 },
  { a: '2019年2月', b: '新增', c: 29 },
  { a: '2019年3月', b: '报废', c: 784 },
  { a: '2019年3月', b: '新增', c: 230 },
  { a: '2019年4月', b: '报废', c: 239 },
  { a: '2019年4月', b: '新增', c: 324 },
  { a: '2019年5月', b: '报废', c: 162 },
  { a: '2019年5月', b: '新增', c: 40 },
]

const xData = [...new Set(excelJson.map((item) => item.a))]
const legendData = [...new Set(excelJson.map((item) => item.b))]

const colorData = ['rgb(253, 3, 62)', 'rgb(32, 15, 253)']

const seriesData = legendData.map((name, i) => {
  const values = excelJson.filter((item) => item.b === name).map((item) => item.c)
  return {
    name,
    type: 'line' as const,
    smooth: true,
    symbol: 'circle',
    symbolSize: 9,
    showSymbol: false,
    lineStyle: {
      color: colorData[i],
      width: 3,
      shadowColor: 'rgba(0,0,0,0.4)',
      shadowBlur: 10,
      shadowOffsetX: 4,
      shadowOffsetY: 10,
    },
    data: values,
  }
})

onMounted(() => {
  if (!chartRef.value) return
  chartInstance = echarts.init(chartRef.value)

  const option: echarts.EChartsCoreOption = {
    tooltip: {
      trigger: 'axis',
      axisPointer: { animation: false },
    },
    legend: {
      data: legendData,
      top: '10%',
      textStyle: { color: '#fff' },
    },
    xAxis: [
      {
        type: 'category',
        boundaryGap: false,
        axisLine: { onZero: true },
        axisLabel: { textStyle: { color: '#fff' } },
        data: xData,
      },
    ],
    yAxis: [
      {
        type: 'value',
        axisLabel: { textStyle: { color: '#fff' } },
      },
    ],
    series: seriesData,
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
