<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import * as echarts from 'echarts'
import { useMapGeoJson } from '@/composables/useMapGeoJson'

interface MapDataItem {
  name: string
  value: number
}

const props = defineProps<{
  data: MapDataItem[]
}>()

const mapReady = ref(false)

// 面板数据是广东省市级名称，必须配省级（440000）地图；
// 此前误用全国 china.json，市级名称一个都匹配不上（2026-12 审计修正）
const { geoJson, load: loadGdMap } = useMapGeoJson('广东', '/map-geojson/440000.json')

const option = computed(() => {
  const yMax = Math.max(...props.data.map((item) => item.value))

  return {
    animation: true,
    tooltip: {
      show: true,
      trigger: 'item',
      formatter: '{b}<br/>{c} (件)',
    },
    visualMap: {
      min: 0,
      max: yMax,
      text: ['高', '低'],
      orient: 'horizontal',
      itemWidth: 15,
      itemHeight: 200,
      right: 0,
      bottom: 30,
      inRange: {
        color: ['#75ddff', '#0e94eb'],
      },
      textStyle: {
        color: 'white',
      },
    },
    series: [
      {
        name: '数据名称',
        type: 'map',
        map: '广东',
        selectedMode: 'multiple',
        tooltip: {
          trigger: 'item',
          formatter: '{b}<br/>{c} (件)',
        },
        itemStyle: {
          borderWidth: 1,
          borderColor: '#0e94eb',
          areaColor: 'rgba(14, 148, 234, 0.1)',
        },
        emphasis: {
          borderWidth: 1,
          borderColor: '#fff',
          itemStyle: {
            areaColor: 'rgba(14, 148, 234, 0.3)',
          },
          label: {
            show: true,
            color: '#fff',
          },
        },
        data: props.data,
      },
    ],
  }
})

onMounted(async () => {
  if (!geoJson.value) await loadGdMap()
  if (!geoJson.value) return

  echarts.registerMap('广东', geoJson.value as Parameters<typeof echarts.registerMap>[1])
  mapReady.value = true
})
</script>

<template>
  <v-chart v-if="mapReady" class="w-full h-full" :option="option" autoresize />
</template>
