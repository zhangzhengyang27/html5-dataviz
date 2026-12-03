<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'
import type { ECharts } from 'echarts'
import mapData from '../data/map.json'

interface MapItem {
  name: string
  children: { name: string; value: number[] }[]
}

const chartRef = ref<HTMLElement>()
let chart: ECharts | null = null
const allData = ref<MapItem[]>([])

function initChart() {
  if (!chartRef.value) return
  chart = echarts.init(chartRef.value, 'dark')

  const initOption: echarts.EChartsCoreOption = {
    backgroundColor: 'transparent',
    geo: {
      type: 'map',
      map: 'china',
      top: '5%',
      bottom: '5%',
      roam: false,
      itemStyle: {
        areaColor: 'rgba(37, 125, 255, 0.3)',
        borderColor: 'rgba(0, 212, 255, 0.5)',
        borderWidth: 1,
      },
      emphasis: {
        itemStyle: {
          areaColor: 'rgba(0, 212, 255, 0.5)',
          borderColor: '#00d4ff',
          borderWidth: 2,
        },
      },
    },
    legend: {
      left: '5%',
      bottom: '5%',
      orient: 'vertical',
      textStyle: { color: '#b7e1ff' },
    },
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(10, 18, 40, 0.9)',
      borderColor: 'rgba(37, 125, 255, 0.3)',
      textStyle: { color: '#b7e1ff' },
      formatter: (params: { name: string; value?: number[] }) => {
        return params.name + ' : ' + (params.value?.[2] || params.value || '')
      },
    },
  }
  chart.setOption(initOption)
}

function updateChart() {
  if (!chart) return
  const legendArr = allData.value.map((item) => item.name)
  const seriesArr = allData.value.map((item) => ({
    type: 'effectScatter' as const,
    rippleEffect: {
      scale: 5,
      brushType: 'stroke' as const,
    },
    name: item.name,
    data: item.children.map((child) => ({
      name: child.name,
      value: child.value,
    })),
    coordinateSystem: 'geo' as const,
    itemStyle: {
      color: '#00d4ff',
    },
  }))

  const dataOption: echarts.EChartsCoreOption = {
    legend: { data: legendArr },
    series: seriesArr,
  }
  chart.setOption(dataOption)
}

function screenAdapter() {
  if (!chart || !chartRef.value) return
  const titleFontSize = (chartRef.value.offsetWidth / 100) * 3.6
  const adapterOption: echarts.EChartsCoreOption = {
    legend: {
      itemWidth: titleFontSize / 2,
      itemHeight: titleFontSize / 2,
      itemGap: titleFontSize / 2,
      textStyle: { fontSize: titleFontSize / 2 },
    },
  }
  chart.setOption(adapterOption)
  chart.resize()
}

onMounted(async () => {
  // ECharts 5+ 必须先注册地图 GeoJSON，否则 geo/map 组件报 regions 错误
  const chinaGeoJson = await import('@/assets/geo/china.json')
  echarts.registerMap('china', chinaGeoJson.default as Parameters<typeof echarts.registerMap>[1])
  initChart()
  allData.value = mapData as MapItem[]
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
  <div ref="chartRef" class="w-full h-full" />
</template>
