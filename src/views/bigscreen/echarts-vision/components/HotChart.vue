<script setup lang="ts">
import { ref, onMounted, onUnmounted, computed } from 'vue'
import * as echarts from 'echarts'
import type { ECharts } from 'echarts'
import hotData from '../data/hot.json'

interface HotChild {
  name: string
  value: number
  children?: HotChild[]
}

interface HotItem {
  name: string
  children: HotChild[]
}

const chartRef = ref<HTMLElement>()
let chart: ECharts | null = null
const allData = ref<HotItem[]>([])
const currentIndex = ref(0)
const titleFontSize = ref(14)

const catName = computed(() => {
  if (!allData.value.length) return ''
  return allData.value[currentIndex.value].name
})

function initChart() {
  if (!chartRef.value) return
  chart = echarts.init(chartRef.value, 'dark')

  const initOption: echarts.EChartsCoreOption = {
    backgroundColor: 'transparent',
    legend: {
      top: '10%',
      icon: 'circle',
      textStyle: { color: '#b7e1ff', fontSize: 10 },
    },
    tooltip: {
      show: true,
      backgroundColor: 'rgba(10, 18, 40, 0.9)',
      borderColor: 'rgba(37, 125, 255, 0.3)',
      textStyle: { color: '#b7e1ff' },
      formatter: (arg: { data: { children: HotChild[] } }) => {
        const thirdCategory = arg.data.children as HotChild[]
        let total = 0
        thirdCategory.forEach((item) => {
          total += item.value
        })
        let retStr = ''
        thirdCategory.forEach((item) => {
          retStr += `${item.name}:${Math.round((item.value / total) * 100)}%<br/>`
        })
        return retStr
      },
    },
    series: [
      {
        type: 'pie',
        label: { show: false },
        emphasis: {
          label: { show: true, color: '#fff' },
          labelLine: { show: true, lineStyle: { color: 'rgba(37, 125, 255, 0.5)' } },
        },
        itemStyle: {
          borderColor: 'rgba(10, 18, 40, 0.8)',
          borderWidth: 2,
        },
      },
    ],
  }
  chart.setOption(initOption)
}

function getData() {
  allData.value = hotData as HotItem[]
  updateChart()
}

function updateChart() {
  if (!chart || !allData.value.length) return

  const legendData = allData.value[currentIndex.value].children.map((item) => item.name)
  const seriesData = allData.value[currentIndex.value].children.map((item) => ({
    name: item.name,
    value: item.value,
    children: item.children,
  }))

  const dataOption: echarts.EChartsCoreOption = {
    legend: { data: legendData },
    series: [{ data: seriesData }],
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
      itemGap: titleFontSize.value / 2,
      textStyle: { fontSize: titleFontSize.value / 2 },
    },
    series: [
      {
        radius: titleFontSize.value * 4.5,
        center: ['50%', '60%'],
      },
    ],
  }
  chart.setOption(adapterOption)
  chart.resize()
}

function toLeft() {
  currentIndex.value--
  if (currentIndex.value < 0) {
    currentIndex.value = allData.value.length - 1
  }
  updateChart()
}

function toRight() {
  currentIndex.value++
  if (currentIndex.value > allData.value.length - 1) {
    currentIndex.value = 0
  }
  updateChart()
}

onMounted(() => {
  initChart()
  getData()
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
    <div class="absolute top-2 right-4 z-10 flex items-center gap-3">
      <span
        class="cursor-pointer text-[#00d4ff] hover:text-[#00f2ff] text-lg transition-colors select-none"
        @click="toLeft"
      >
        ◀
      </span>
      <span class="text-[#b7e1ff] text-sm font-medium min-w-[60px] text-center">{{ catName }}</span>
      <span
        class="cursor-pointer text-[#00d4ff] hover:text-[#00f2ff] text-lg transition-colors select-none"
        @click="toRight"
      >
        ▶
      </span>
    </div>
    <div ref="chartRef" class="w-full h-full" />
  </div>
</template>
