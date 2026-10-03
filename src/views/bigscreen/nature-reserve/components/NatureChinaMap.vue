<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import * as echarts from 'echarts'

interface MapDataItem {
  name: string
  value: number
}

const props = defineProps<{
  data: MapDataItem[]
}>()

const mapLoaded = ref(false)

const chartOption = computed<echarts.EChartsCoreOption>(() => {
  if (!mapLoaded.value) return {}

  return {
    tooltip: {
      trigger: 'item',
      backgroundColor: 'rgba(10, 22, 48, 0.9)',
      borderColor: '#00d4ff',
      borderWidth: 1,
      padding: 12,
      textStyle: {
        color: '#fff',
      },
      formatter: (params: unknown) => {
        const p = params as { name: string; value: number | number[] }
        const value = Array.isArray(p.value) ? (p.value[2] ?? 0) : (p.value ?? 0)
        return `<div style="font-size:14px;font-weight:bold;margin-bottom:4px;">${p.name}</div>
                <div style="color:#00d4ff;">监测值：${value}</div>`
      },
    },
    visualMap: {
      show: false,
      min: 0,
      max: 1000,
      inRange: {
        color: ['#0a3d6b', '#0e5f9e', '#1282d1', '#16a4ff'],
      },
    },
    geo: {
      map: 'china',
      roam: false,
      label: {
        show: true,
        color: '#a8d8ff',
        fontSize: 10,
      },
      itemStyle: {
        areaColor: '#0c2a4d',
        borderColor: '#1a8cff',
        borderWidth: 1,
        shadowColor: 'rgba(0, 132, 255, 0.4)',
        shadowBlur: 10,
      },
      emphasis: {
        label: { color: '#fff' },
        itemStyle: {
          areaColor: '#1a9fff',
          borderColor: '#00d4ff',
          borderWidth: 2,
        },
      },
      select: {
        disabled: true,
      },
    },
    series: [
      {
        type: 'map',
        map: 'china',
        geoIndex: 0,
        data: props.data,
      },
      {
        type: 'effectScatter',
        coordinateSystem: 'geo',
        data: [
          { name: '北京', value: [116.407526, 39.90403, 820] },
          { name: '上海', value: [121.473701, 31.230416, 760] },
          { name: '广州', value: [113.264435, 23.129163, 680] },
          { name: '成都', value: [104.066541, 30.572269, 590] },
        ],
        symbolSize: 8,
        rippleEffect: {
          period: 4,
          scale: 3,
          brushType: 'stroke',
        },
        itemStyle: {
          color: '#00d4ff',
          shadowBlur: 10,
          shadowColor: '#00d4ff',
        },
        label: {
          show: false,
        },
      },
    ],
  }
})

onMounted(async () => {
  const chinaGeoJson = await import('@/assets/geo/china.json')
  echarts.registerMap('china', chinaGeoJson.default as Parameters<typeof echarts.registerMap>[1])
  mapLoaded.value = true
})
</script>

<template>
  <v-chart class="w-full h-full" :option="chartOption" autoresize />
</template>
