<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'

const chartRef = ref<HTMLDivElement | null>(null)
let chartInstance: echarts.ECharts | null = null

const excelJson = [
  { a: '宣城市特检', b: 14078 },
  { a: '滁州市特检', b: 14514 },
  { a: '芜湖市特检', b: 14565 },
  { a: '淮南市特检', b: 15082 },
  { a: '安徽省特检', b: 59056 },
]

const xData = excelJson.map((item) => item.a)
const legendData = excelJson.map((item) => item.b)

let handleResize: (() => void) | null = null

onMounted(() => {
  setTimeout(() => {
    if (!chartRef.value) return
    chartInstance = echarts.init(chartRef.value)

    const option: echarts.EChartsCoreOption = {
      color: ['#5490CB', '#CCCCCC'],
      tooltip: {
        trigger: 'item',
        formatter: '数量:{c0}',
        backgroundColor: 'rgba(255,255,255,0.7)',
        borderColor: '#458CDC',
        borderWidth: 1,
        borderRadius: 0,
        textStyle: { color: '#333' },
      },
      grid: {
        left: '3%',
        right: '10%',
        bottom: '3%',
        containLabel: true,
      },
      xAxis: {
        type: 'value',
        axisLine: { lineStyle: { color: '#fff' } },
        splitLine: { show: false },
        max: 60000,
      },
      yAxis: {
        type: 'category',
        data: xData,
        axisTick: { alignWithLabel: true },
        axisLine: { lineStyle: { color: '#fff' } },
        axisLabel: { color: '#fff', fontSize: 14 },
        splitLine: { show: false },
      },
      series: [
        {
          type: 'bar',
          data: [60000, 60000, 60000, 60000, 60000],
          barWidth: '30%',
          barGap: '200%',
          barMaxWidth: 40,
          label: {
            show: false,
            position: 'right',
            formatter: '{c}',
            color: '#fff',
            fontSize: 14,
          },
          itemStyle: {
            barBorderRadius: 50,
            color: 'rgba(1,119,212,0.2)',
          },
        },
        {
          type: 'bar',
          data: legendData,
          barWidth: '30%',
          barGap: '-100%',
          barMaxWidth: 40,
          label: {
            show: true,
            position: 'right',
            formatter: '{c}',
            color: '#fff',
            fontSize: 12,
          },
          itemStyle: {
            barBorderRadius: 50,
            color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
              { offset: 0, color: '#00A0FD' },
              { offset: 0.8, color: '#B0DD5B' },
            ]),
          },
        },
      ],
    }

    chartInstance.setOption(option)

    handleResize = () => chartInstance?.resize()
    window.addEventListener('resize', handleResize)
  }, 100)
})

onUnmounted(() => {
  if (handleResize) {
    window.removeEventListener('resize', handleResize)
  }
  chartInstance?.dispose()
  chartInstance = null
})
</script>

<template>
  <div ref="chartRef" class="w-full h-full" />
</template>
