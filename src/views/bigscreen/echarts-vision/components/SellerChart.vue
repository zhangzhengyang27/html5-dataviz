<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'
import type { ECharts } from 'echarts'
import sellerData from '../data/seller.json'

interface SellerItem {
  name: string
  value: number
}

const chartRef = ref<HTMLElement>()
let chart: ECharts | null = null
const allData = ref<SellerItem[]>([])
const currentPage = ref(1)
const totalPage = ref(0)
let timerId: number | null = null

function initChart() {
  if (!chartRef.value) return
  chart = echarts.init(chartRef.value, 'dark')

  const initOption: echarts.EChartsCoreOption = {
    backgroundColor: 'transparent',
    grid: {
      top: '15%',
      left: '3%',
      right: '6%',
      bottom: '3%',
      containLabel: true,
    },
    xAxis: {
      type: 'value',
      axisLine: { lineStyle: { color: 'rgba(37, 125, 255, 0.3)' } },
      axisLabel: { color: '#b7e1ff', fontSize: 10 },
      splitLine: { lineStyle: { color: 'rgba(37, 125, 255, 0.1)' } },
    },
    yAxis: {
      type: 'category',
      axisLine: { lineStyle: { color: 'rgba(37, 125, 255, 0.3)' } },
      axisLabel: { color: '#b7e1ff', fontSize: 10 },
    },
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(10, 18, 40, 0.9)',
      borderColor: 'rgba(37, 125, 255, 0.3)',
      textStyle: { color: '#b7e1ff' },
      axisPointer: {
        type: 'line',
        z: 0,
        lineStyle: { color: 'rgba(37, 125, 255, 0.3)' },
      },
    },
    series: [
      {
        type: 'bar',
        label: {
          show: true,
          position: 'right',
          textStyle: { color: '#b7e1ff' },
        },
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
            { offset: 0, color: '#257dff' },
            { offset: 1, color: '#00d4ff' },
          ]),
          borderRadius: [0, 4, 4, 0],
        },
      },
    ],
  }
  chart.setOption(initOption)

  chart.on('mouseover', () => {
    if (timerId) clearInterval(timerId)
  })
  chart.on('mouseout', () => {
    startInterval()
  })
}

function getData() {
  allData.value = [...sellerData].sort((a, b) => a.value - b.value)
  totalPage.value =
    allData.value.length % 5 === 0 ? allData.value.length / 5 : Math.ceil(allData.value.length / 5)
  updateChart()
  startInterval()
}

function updateChart() {
  if (!chart) return
  const start = (currentPage.value - 1) * 5
  const end = currentPage.value * 5
  const showData = allData.value.slice(start, end)
  const sellerNames = showData.map((item) => item.name)
  const sellerValues = showData.map((item) => item.value)

  const dataOption: echarts.EChartsCoreOption = {
    yAxis: { data: sellerNames },
    series: [{ data: sellerValues }],
  }
  chart.setOption(dataOption)
}

function startInterval() {
  if (timerId) clearInterval(timerId)
  timerId = window.setInterval(() => {
    currentPage.value++
    if (currentPage.value > totalPage.value) {
      currentPage.value = 1
    }
    updateChart()
  }, 3000)
}

function screenAdapter() {
  if (!chart || !chartRef.value) return
  const titleFontSize = (chartRef.value.offsetWidth / 100) * 3.6
  const adapterOption: echarts.EChartsCoreOption = {
    series: [
      {
        barWidth: titleFontSize,
        itemStyle: {
          borderRadius: [0, titleFontSize / 2, titleFontSize / 2, 0],
        },
      },
    ],
  }
  chart.setOption(adapterOption)
  chart.resize()
}

onMounted(() => {
  initChart()
  getData()
  window.addEventListener('resize', screenAdapter)
  screenAdapter()
})

onUnmounted(() => {
  if (timerId) clearInterval(timerId)
  window.removeEventListener('resize', screenAdapter)
  chart?.dispose()
})
</script>

<template>
  <div ref="chartRef" class="w-full h-full" />
</template>
