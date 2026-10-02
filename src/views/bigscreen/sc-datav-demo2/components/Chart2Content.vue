<!-- Chart2 - 用电量预测 (双线图 + auto dataZoom) -->
<template>
  <v-chart ref="chartRef" :option="option" autoresize />
</template>

<script setup lang="ts">
// @ts-nocheck
import { ref, onMounted, onUnmounted, inject, watch, computed } from 'vue'
import type { Ref } from 'vue'
import VChart from 'vue-echarts'
import type { CityData } from '../ScDatavDemo2Page.vue'
import { use } from 'echarts/core'
import { LineChart } from 'echarts/charts'
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
  DataZoomComponent,
  MarkPointComponent,
} from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import type { ECharts } from 'echarts/core'

use([
  LineChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  DataZoomComponent,
  MarkPointComponent,
  CanvasRenderer,
])

const selectedCity = inject<Ref<string>>('selectedCity', ref('四川省'))
const cityData = inject<Ref<Record<string, CityData>>>('cityData', ref({}))

const chartRef = ref<InstanceType<typeof VChart> | null>(null)
let xLength = 0
let intervalId: ReturnType<typeof setInterval>

const colors = ['#3061DB', '#BDCFFF']
const dataType = { type1: '今年', type2: '去年' }

const generateRawData = (values?: number[]) => {
  const data: [string[], number[], number[]] = [[], [], []]
  for (let i = 0; i < 30; i++) {
    data[0].push(`${i + 1}`.padStart(2, '0'))
    const base = values ? values[i % values.length] : i * 100
    data[1].push(Math.round(base + Math.random() * base * 0.3))
    data[2].push(Math.round(base * 0.9 + Math.random() * base * 0.3))
  }
  return data
}

const rawData = ref<[string[], number[], number[]]>(generateRawData())

const option = ref({
  tooltip: {
    trigger: 'axis',
    axisPointer: { type: 'shadow' },
    textStyle: { color: 'rgba(255, 255, 255,0.8)' },
    backgroundColor: 'rgba(0, 0, 0,0.8)',
    borderColor: colors[1],
    borderWidth: 1,
    borderRadius: 8,
  },
  grid: { top: 16, bottom: 16, left: 16, right: 16, outerBoundsMode: 'same' },
  legend: {
    right: 16,
    top: 0,
    data: Object.values(dataType).map((item, index) => ({
      name: item,
      value: 2000,
      icon: 'none',
      textStyle: { color: colors[index] },
    })),
  },
  calculable: true,
  xAxis: {
    type: 'category',
    boundaryGap: false,
    axisLine: { lineStyle: { color: 'rgba(255, 255, 255, 0.1)' } },
    axisLabel: { interval: 0, color: 'rgba(255, 255, 255, 0.6)' },
    splitLine: { show: false },
    axisTick: { show: false },
    data: rawData.value[0],
  },
  yAxis: {
    type: 'value',
    axisLabel: { interval: 0, color: 'rgba(255, 255, 255, 0.6)' },
    splitLine: { show: false },
    axisLine: { show: true, lineStyle: { color: 'rgba(255, 255, 255, 0.1)' } },
  },
  dataZoom: { type: 'slider', show: false, realtime: true, startValue: 0, endValue: 8 },
  series: [
    {
      name: '今年',
      type: 'line',
      symbol: 'none',
      smooth: true,
      itemStyle: { color: colors[0] },
      areaStyle: {
        color: {
          type: 'linear',
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [
            { offset: 0, color: colors[0] },
            { offset: 1, color: 'rgba(0,0,0,0.1)' },
          ],
          global: false,
        },
      },
      markPoint: {
        symbol: 'rect',
        symbolSize: [50, 20],
        symbolOffset: [0, -10],
        label: { color: '#ffffff' },
        data: [{ type: 'max', name: '最大值' }],
      },
      data: rawData.value[1],
    },
    {
      name: '去年',
      type: 'line',
      symbol: 'none',
      smooth: true,
      itemStyle: { color: colors[1] },
      areaStyle: {
        color: {
          type: 'linear',
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: [
            { offset: 0, color: colors[1] },
            { offset: 1, color: 'rgba(255,255,255,0.1)' },
          ],
          global: false,
        },
      },
      markPoint: {
        symbol: 'rect',
        symbolSize: [50, 20],
        symbolOffset: [0, -10],
        label: { color: '#ffffff' },
        data: [{ type: 'max', name: '最大值' }],
      },
      data: rawData.value[2],
    },
  ],
})

const getCurrentData = () => {
  return cityData.value[selectedCity.value] || cityData.value['四川省'] || null
}

watch(selectedCity, () => {
  const data = getCurrentData()
  if (!data) return
  rawData.value = generateRawData(data.用电量预测)
  const chart = chartRef.value?.chart as ECharts | undefined
  if (chart) {
    chart.setOption({
      xAxis: { data: rawData.value[0] },
      series: [{ data: rawData.value[1] }, { data: rawData.value[2] }],
    })
  }
})

onMounted(() => {
  intervalId = setInterval(() => {
    const chart = chartRef.value?.chart as ECharts | undefined
    if (chart) {
      chart.dispatchAction({ type: 'dataZoom', startValue: xLength, endValue: xLength + 8 })
      xLength = (xLength + 1) % (rawData.value[0].length - 8)
    }
  }, 2000)
})

onUnmounted(() => clearInterval(intervalId))
</script>
