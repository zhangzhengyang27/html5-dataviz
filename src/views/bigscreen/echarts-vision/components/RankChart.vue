<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'
import type { ECharts } from 'echarts'
import rankData from '../data/rank.json'

interface RankItem {
  name: string
  value: number
}

const chartRef = ref<HTMLElement>()
let chart: ECharts | null = null
const allData = ref<RankItem[]>([])
const startValue = ref(0)
const endValue = ref(9)
let timerId: number | null = null

function initChart() {
  if (!chartRef.value) return
  chart = echarts.init(chartRef.value, 'dark')

  const initOption: echarts.EChartsCoreOption = {
    backgroundColor: 'transparent',
    grid: {
      top: '10%',
      left: '5%',
      right: '5%',
      bottom: '5%',
      containLabel: true,
    },
    tooltip: {
      show: true,
      backgroundColor: 'rgba(10, 18, 40, 0.9)',
      borderColor: 'rgba(37, 125, 255, 0.3)',
      textStyle: { color: '#b7e1ff' },
    },
    xAxis: {
      type: 'category',
      axisLine: { lineStyle: { color: 'rgba(37, 125, 255, 0.3)' } },
      axisLabel: { color: '#b7e1ff', fontSize: 10 },
    },
    yAxis: {
      type: 'value',
      axisLine: { lineStyle: { color: 'rgba(37, 125, 255, 0.3)' } },
      axisLabel: { color: '#b7e1ff', fontSize: 10 },
      splitLine: { lineStyle: { color: 'rgba(37, 125, 255, 0.1)' } },
    },
    series: [
      {
        type: 'bar',
        itemStyle: {
          borderRadius: [4, 4, 0, 0],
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
  allData.value = [...rankData].sort((a, b) => b.value - a.value)
  updateChart()
  startInterval()
}

function updateChart() {
  if (!chart) return

  const colorArr = [
    ['#00d4ff', '#257dff'],
    ['#00e5a0', '#33b734'],
    ['#7b2fff', '#ab6ee5'],
  ]

  const provinceArr = allData.value.map((item) => item.name)
  const valueArr = allData.value.map((item) => item.value)

  const dataOption: echarts.EChartsCoreOption = {
    xAxis: { data: provinceArr },
    dataZoom: {
      show: false,
      startValue: startValue.value,
      endValue: endValue.value,
    },
    series: [
      {
        data: valueArr,
        itemStyle: {
          color: (arg: { value: number }) => {
            let targetColorArr = colorArr[2]
            if (arg.value > 300) {
              targetColorArr = colorArr[0]
            } else if (arg.value > 200) {
              targetColorArr = colorArr[1]
            }
            return new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: targetColorArr[0] },
              { offset: 1, color: targetColorArr[1] },
            ])
          },
        },
      },
    ],
  }
  chart.setOption(dataOption)
}

function screenAdapter() {
  if (!chart || !chartRef.value) return
  const titleFontSize = (chartRef.value.offsetWidth / 100) * 3.6
  const adapterOption: echarts.EChartsCoreOption = {
    series: [
      {
        barWidth: titleFontSize,
        itemStyle: {
          borderRadius: [titleFontSize / 2, titleFontSize / 2, 0, 0],
        },
      },
    ],
  }
  chart.setOption(adapterOption)
  chart.resize()
}

function startInterval() {
  if (timerId) clearInterval(timerId)
  timerId = window.setInterval(() => {
    startValue.value++
    endValue.value++
    if (endValue.value > allData.value.length - 1) {
      startValue.value = 0
      endValue.value = 9
    }
    updateChart()
  }, 2000)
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
