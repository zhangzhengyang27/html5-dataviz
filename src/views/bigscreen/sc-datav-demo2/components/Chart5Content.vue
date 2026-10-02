<!-- Chart5 - 用电大市TOP5 (雷达图) -->
<template>
  <v-chart :option="option" autoresize />
</template>

<script setup lang="ts">
import VChart from 'vue-echarts'
import { use } from 'echarts/core'
import { ref, inject, watch } from 'vue'
import type { Ref } from 'vue'
import { RadarChart } from 'echarts/charts'
import { TooltipComponent, LegendComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'
import type { CityData } from '../ScDatavDemo2Page.vue'

use([RadarChart, TooltipComponent, LegendComponent, CanvasRenderer])

const selectedCity = inject<Ref<string>>('selectedCity', ref('四川省'))
const cityData = inject<Ref<Record<string, CityData>>>('cityData', ref({}))

const indicator = [
  { name: '成都市', max: 3000 },
  { name: '绵阳市', max: 1500 },
  { name: '德阳市', max: 1200 },
  { name: '宜宾市', max: 1200 },
  { name: '达州市', max: 1000 },
]

const getCurrentData = () => {
  return cityData.value[selectedCity.value] || cityData.value['四川省'] || null
}

const generateRadarData = (cityName: string) => {
  const current = getCurrentData()
  const base = current?.总发电量 ?? 500
  const cityMap: Record<string, number> = {
    成都市: 2850,
    绵阳市: 920,
    德阳市: 780,
    宜宾市: 720,
    达州市: 650,
  }
  return indicator.map((item) => {
    if (item.name === cityName) return Math.min(base, item.max)
    const cityBase = cityMap[item.name] ?? 500
    const ratio = cityBase / 3000
    return Math.min(item.max * ratio + Math.random() * 100, item.max)
  })
}

const data = ref<number[]>(generateRadarData(selectedCity.value))

const option = ref({
  radar: {
    center: ['50%', '50%'],
    radius: '100%',
    axisName: { color: '#BCDCFF' },
    axisNameGap: 0,
    indicator,
    splitLine: { show: false },
    splitArea: { show: false },
    axisLine: { show: false },
  },
  series: [
    {
      type: 'radar',
      data: [data.value],
      label: {
        show: true,
        formatter: (params: { value: number }) => Math.round(params.value).toString(),
        color: '#bdcfff',
        align: 'right',
        distance: 10,
      },
      symbolSize: [6, 6],
      lineStyle: { width: 0 },
      areaStyle: { color: '#bdcfff', opacity: 0.6 },
    },
    ...[1000, 900, 800, 700, 600, 500, 400].map((v, i) => ({
      type: 'radar' as const,
      data: [[v, v, v, v, v, v]],
      symbol: 'none' as const,
      lineStyle: { width: 0 },
      itemStyle: {
        color: ['#4175F5', '#2C72C8', '#3061DB', '#3061DB', '#3061DB', '#3061DB', '#3061DB'][i],
      },
      areaStyle: {
        color: ['#4175F5', '#2C72C8', '#3061DB', '#3061DB', '#3061DB', '#3061DB', '#3061DB'][i],
        opacity: [0.06, 0.12, 0.18, 0.19, 0.17, 0.16, 0.13][i],
      },
    })),
  ],
})

watch(selectedCity, () => {
  data.value = generateRadarData(selectedCity.value)
})
</script>
