<!-- Chart3 - 上半年发电情况 (bar + auto tooltip) -->
<template>
  <v-chart ref="chartRef" :option="option" autoresize />
</template>

<script setup lang="ts">
// @ts-nocheck
import { ref, onMounted, onUnmounted, inject, watch } from 'vue'
import type { Ref } from 'vue'
import VChart from 'vue-echarts'
import type { CityData } from '../ScDatavDemo2Page.vue'
import { use } from 'echarts/core'
import { BarChart } from 'echarts/charts'
import { GridComponent, TooltipComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import type { ECharts } from 'echarts/core'

use([BarChart, GridComponent, TooltipComponent, CanvasRenderer])

const selectedCity = inject<Ref<string>>('selectedCity', ref('四川省'))
const cityData = inject<Ref<Record<string, CityData>>>('cityData', ref({}))

const chartRef = ref<InstanceType<typeof VChart> | null>(null)
let tipIndex = 0
let intervalId: ReturnType<typeof setInterval>

const colors = ['#3061DB', '#BDCFFF']
const xData = ['50', '50~100', '100~500', '500~1000', '1000']
const data = ref<number[]>([3000, 2000, 4000, 5000, 4500])

const option = ref({
  tooltip: {
    trigger: 'axis',
    backgroundColor: 'rgba(0, 0, 0,0.8)',
    borderColor: colors[1],
    borderWidth: 1,
    borderRadius: 8,
    textStyle: { color: 'rgba(255, 255, 255,0.8)', fontSize: 13, align: 'left' },
    axisPointer: { type: 'line', lineStyle: { width: 1, type: 'dotted', color: colors[0] } },
  },
  grid: { top: '20%', bottom: '5%', left: 10, right: 10, outerBoundsMode: 'same' },
  xAxis: {
    type: 'category',
    axisLine: { lineStyle: { color: 'rgba(255, 255, 255, 0.1)' } },
    axisLabel: { interval: 0, color: 'rgba(255, 255, 255, 0.6)' },
    axisTick: { show: false },
    data: xData,
  },
  yAxis: {
    type: 'value',
    splitLine: { show: false },
    axisLine: { show: false },
    axisLabel: { color: 'rgba(255, 255, 255, 0.6)' },
    axisTick: { show: false },
  },
  series: [
    {
      name: '',
      type: 'bar',
      barWidth: 30,
      label: { show: true, position: 'top', color: 'rgba(255, 255, 255, 0.8)' },
      itemStyle: {
        color: {
          type: 'linear',
          x: 0,
          y: 0,
          x2: 0,
          y2: 1,
          colorStops: colors.map((c, i) => ({ offset: i, color: c })),
          global: false,
        },
      },
      data: data.value,
    },
  ],
})

const getCurrentData = () => {
  return cityData.value[selectedCity.value] || cityData.value['四川省'] || null
}

watch(selectedCity, () => {
  const current = getCurrentData()
  if (!current) return
  data.value =
    current.上半年发电情况.length >= 5
      ? current.上半年发电情况.slice(0, 5)
      : [3000, 2000, 4000, 5000, 4500]
  const chart = chartRef.value?.chart as ECharts | undefined
  if (chart) {
    chart.setOption({ series: [{ data: data.value }] })
  }
})

onMounted(() => {
  intervalId = setInterval(() => {
    const chart = chartRef.value?.chart as ECharts | undefined
    if (chart) {
      chart.dispatchAction({ type: 'showTip', seriesIndex: 0, dataIndex: tipIndex })
      tipIndex = (tipIndex + 1) % data.value.length
    }
  }, 3000)
})

onUnmounted(() => clearInterval(intervalId))
</script>
