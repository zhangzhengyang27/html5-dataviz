<template>
  <v-chart class="w-full h-[330px]" :option="chartOption" autoresize />
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useMapGeoJson } from '@/composables/useMapGeoJson'
import { darkTheme } from '@/config/dashboardDark'
import type { MapDataItem } from '@/types/datavDashboard'

const props = defineProps<{
  cdata: MapDataItem[]
}>()

const { geoJson, load: loadMapData } = useMapGeoJson('福建', '/big-data-platform/fujian.json')

const geoCoordMap: Record<string, number[]> = {
  厦门市: [118.11022, 24.490474, 20],
  福州市: [119.206239, 26.275302, 20],
  泉州市: [118.589421, 24.908853, 20],
  漳州市: [117.561801, 24.510897, 20],
  龙岩市: [116.82978, 25.391603, 20],
  莆田市: [119.007558, 25.591011, 20],
  三明市: [117.435001, 26.465444, 20],
  南平市: [118.178459, 27.535627, 20],
  宁德市: [119.527082, 27.15924, 20],
}

function convertData(data: { name: string }[]) {
  return data
    .map((item) => {
      const coord = geoCoordMap[item.name]
      if (!coord) return null
      return {
        name: item.name,
        value: coord.concat(props.cdata.find((d) => d.name === item.name)?.value ?? 0),
      }
    })
    .filter((item): item is { name: string; value: number[] } => item !== null)
}

const chartOption = computed(() => {
  if (!geoJson.value) return {}
  return {
    ...darkTheme,
    tooltip: {
      trigger: 'item',
      textStyle: { fontSize: 14, lineHeight: 22 },
    },
    visualMap: {
      min: 0,
      max: 10,
      show: false,
      seriesIndex: 0,
      inRange: {
        color: ['rgba(41,166,206, .5)', 'rgba(69,117,245, .9)'],
      },
    },
    geo: {
      show: true,
      aspectScale: 0.85,
      zoom: 1.2,
      top: '10%',
      left: '16%',
      map: '福建',
      roam: false,
      itemStyle: {
        areaColor: 'rgba(0,0,0,0)',
        shadowColor: 'rgba(7,114,204, .8)',
        shadowOffsetX: 5,
        shadowOffsetY: 5,
      },
      emphasis: {
        itemStyle: { areaColor: '#00aeef' },
      },
    },
    series: [
      {
        name: '相关指数',
        type: 'map',
        aspectScale: 0.85,
        zoom: 1.2,
        map: '福建',
        top: '10%',
        left: '16%',
        itemStyle: {
          areaColor: 'rgba(19,54,162, .5)',
          borderColor: 'rgba(0,242,252,.3)',
          borderWidth: 1,
          shadowBlur: 7,
          shadowColor: '#00f2fc',
        },
        emphasis: {
          itemStyle: {
            areaColor: '#4f7fff',
            borderColor: 'rgba(0,242,252,.6)',
            borderWidth: 2,
            shadowBlur: 10,
            shadowColor: '#00f2fc',
          },
          label: { color: '#fff' },
        },
        label: {
          show: true,
          position: 'insideRight',
          formatter: (params: { name: string }) => params.name,
          fontSize: 12,
          color: '#efefef',
        },
        data: props.cdata,
      },
      {
        type: 'effectScatter',
        coordinateSystem: 'geo',
        symbolSize: 7,
        effectType: 'ripple',
        showEffectOn: 'render',
        rippleEffect: { period: 4, scale: 2.5, brushType: 'stroke' },
        zlevel: 1,
        itemStyle: {
          color: '#99FBFE',
          shadowBlur: 5,
          shadowColor: '#fff',
        },
        data: convertData(Object.keys(geoCoordMap).map((name) => ({ name }))),
      },
    ],
  }
})

onMounted(() => {
  loadMapData()
})
</script>
