<script setup lang="ts">
import * as echarts from 'echarts'
import chinaGeoJson from '@/assets/geo/china.json'
import mapData from '../data/map.json'

interface MapItem {
  name: string
  children: { name: string; value: number[] }[]
}

const allData = mapData as MapItem[]

echarts.registerMap('china', chinaGeoJson as Parameters<typeof echarts.registerMap>[1])

const legendArr = allData.map((item) => item.name)
const seriesArr = allData.map((item) => ({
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

const option = {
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
    data: legendArr,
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
  series: seriesArr,
}
</script>

<template>
  <v-chart class="w-full h-full" :option="option" autoresize />
</template>
