<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'
import type { ECharts } from 'echarts'
import stockData from '../data/stock.json'

interface StockItem {
  name: string
  stock: number
  sales: number
}

const chartRef = ref<HTMLElement>()
let chart: ECharts | null = null
const allData = ref<StockItem[]>([])
const currentIndex = ref(0)
let timerId: number | null = null

const centerArr: [string, string][] = [
  ['18%', '40%'],
  ['50%', '40%'],
  ['82%', '40%'],
  ['34%', '75%'],
  ['66%', '75%'],
]

const colorArr = [
  ['#00d4ff', '#257dff'],
  ['#00e5a0', '#33b734'],
  ['#ff9f00', '#ff5f00'],
  ['#7b2fff', '#ab6ee5'],
  ['#00f2ff', '#00b4ff'],
]

function initChart() {
  if (!chartRef.value) return
  chart = echarts.init(chartRef.value, 'dark')

  const initOption: echarts.EChartsCoreOption = {
    backgroundColor: 'transparent',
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
  allData.value = stockData as StockItem[]
  updateChart()
  startInterval()
}

function updateChart() {
  if (!chart) return

  const start = currentIndex.value * 5
  const end = (currentIndex.value + 1) * 5
  const showData = allData.value.slice(start, end)

  const seriesArr = showData.map((item, index) => ({
    type: 'pie' as const,
    center: centerArr[index],
    hoverAnimation: false,
    labelLine: { show: false },
    label: {
      position: 'center' as const,
      color: colorArr[index][0],
      fontSize: 10,
      formatter: `{name|${item.name}}\n{val|${item.sales}}`,
      rich: {
        name: {
          fontSize: 10,
          color: '#b7e1ff',
          lineHeight: 20,
        },
        val: {
          fontSize: 14,
          fontWeight: 'bold',
          color: colorArr[index][0],
        },
      },
    },
    data: [
      {
        value: item.sales,
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 1, 0, 0, [
            { offset: 0, color: colorArr[index][0] },
            { offset: 1, color: colorArr[index][1] },
          ]),
        },
      },
      {
        value: item.stock,
        itemStyle: {
          color: 'rgba(37, 125, 255, 0.1)',
        },
      },
    ],
    radius: ['55%', '70%'],
  }))

  const dataOption: echarts.EChartsCoreOption = {
    series: seriesArr,
  }
  chart.setOption(dataOption)
}

function screenAdapter() {
  if (!chart || !chartRef.value) return
  const titleFontSize = (chartRef.value.offsetWidth / 100) * 3.6
  const innerRadius = titleFontSize * 2.8
  const outterRadius = innerRadius * 1.125

  const seriesArr = Array.from({ length: 5 }, () => ({
    radius: [outterRadius, innerRadius],
    label: { fontSize: titleFontSize / 2 },
  }))

  const adapterOption: echarts.EChartsCoreOption = {
    series: seriesArr,
  }
  chart.setOption(adapterOption)
  chart.resize()
}

function startInterval() {
  if (timerId) clearInterval(timerId)
  timerId = window.setInterval(() => {
    currentIndex.value++
    if (currentIndex.value > 1) {
      currentIndex.value = 0
    }
    updateChart()
  }, 5000)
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
