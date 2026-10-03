<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue'
import * as echarts from 'echarts'
import type { ECharts } from 'echarts'
import trendData from '../data/trend.json'

const chartRef = ref<HTMLElement>()
let chart: ECharts | null = null
const showChoice = ref(false)
const choiceType = ref<'map' | 'seller' | 'commodity'>('map')
const titleFontSize = ref(14)

const allData = trendData

const selectTypes = computed(() => {
  return allData.type.filter((item) => item.key !== choiceType.value)
})

const showTitle = computed(() => {
  return allData[choiceType.value].title
})

function handleSelect(key: 'map' | 'seller' | 'commodity') {
  choiceType.value = key
  updateChart()
  showChoice.value = false
}

function initChart() {
  if (!chartRef.value) return
  chart = echarts.init(chartRef.value, 'dark')

  const initOption: echarts.EChartsCoreOption = {
    backgroundColor: 'transparent',
    grid: {
      left: '3%',
      top: '30%',
      right: '4%',
      bottom: '1%',
      containLabel: true,
    },
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(10, 18, 40, 0.9)',
      borderColor: 'rgba(37, 125, 255, 0.3)',
      textStyle: { color: '#b7e1ff' },
    },
    legend: {
      left: 20,
      top: '10%',
      icon: 'circle',
      textStyle: {
        color: '#b7e1ff',
        fontSize: 10,
      },
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      axisLine: { lineStyle: { color: 'rgba(37, 125, 255, 0.3)' } },
      axisLabel: { color: '#b7e1ff', fontSize: 10 },
    },
    yAxis: {
      type: 'value',
      axisLine: { lineStyle: { color: 'rgba(37, 125, 255, 0.3)' } },
      axisLabel: { color: '#b7e1ff', fontSize: 10 },
      splitLine: { lineStyle: { color: 'rgba(37, 125, 255, 0.1)' } },
    },
  }
  chart.setOption(initOption)
}

function updateChart() {
  if (!chart) return

  const colorArr1 = [
    'rgba(0, 212, 255, 0.5)',
    'rgba(37, 125, 255, 0.5)',
    'rgba(0, 229, 160, 0.5)',
    'rgba(123, 47, 255, 0.5)',
    'rgba(255, 100, 50, 0.5)',
  ]
  const colorArr2 = [
    'rgba(0, 212, 255, 0)',
    'rgba(37, 125, 255, 0)',
    'rgba(0, 229, 160, 0)',
    'rgba(123, 47, 255, 0)',
    'rgba(255, 100, 50, 0)',
  ]

  const timeArr = allData.common.month
  const valueArr = allData[choiceType.value].data
  const seriesArr = valueArr.map((item, index) => ({
    name: item.name,
    type: 'line' as const,
    data: item.data.map((v) => Number(v)),
    stack: choiceType.value,
    areaStyle: {
      color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
        { offset: 0, color: colorArr1[index] },
        { offset: 1, color: colorArr2[index] },
      ]),
    },
    lineStyle: { width: 2 },
    smooth: true,
  }))

  const legendArr = valueArr.map((item) => item.name)

  const dataOption: echarts.EChartsCoreOption = {
    xAxis: { data: timeArr },
    legend: { data: legendArr },
    series: seriesArr,
  }
  chart.setOption(dataOption)
}

function screenAdapter() {
  if (!chart || !chartRef.value) return
  titleFontSize.value = (chartRef.value.offsetWidth / 100) * 3.6
  const adapterOption: echarts.EChartsCoreOption = {
    legend: {
      itemWidth: titleFontSize.value,
      itemHeight: titleFontSize.value,
      itemGap: titleFontSize.value,
      textStyle: { fontSize: titleFontSize.value / 2 },
    },
  }
  chart.setOption(adapterOption)
  chart.resize()
}

onMounted(() => {
  initChart()
  updateChart()
  window.addEventListener('resize', screenAdapter)
  screenAdapter()
})

onUnmounted(() => {
  window.removeEventListener('resize', screenAdapter)
  chart?.dispose()
})
</script>

<template>
  <div class="relative w-full h-full">
    <div class="absolute top-2 left-4 z-10 flex items-center gap-2">
      <span class="text-white text-sm font-medium">{{ showTitle }}</span>
      <span
        class="cursor-pointer text-[#00d4ff] hover:text-[#00f2ff] transition-colors"
        :style="{ fontSize: titleFontSize + 'px' }"
        @click="showChoice = !showChoice"
      >
        ▼
      </span>
      <div
        v-show="showChoice"
        class="absolute top-6 left-0 bg-[#0a1228] border border-[rgba(37,125,255,0.3)] rounded z-20 overflow-hidden"
      >
        <div
          v-for="item in selectTypes"
          :key="item.key"
          class="px-4 py-2 text-sm text-[#b7e1ff] hover:bg-[rgba(37,125,255,0.2)] cursor-pointer transition-colors"
          @click="handleSelect(item.key as 'map' | 'seller' | 'commodity')"
        >
          {{ item.text }}
        </div>
      </div>
    </div>
    <div ref="chartRef" class="w-full h-full" />
  </div>
</template>
