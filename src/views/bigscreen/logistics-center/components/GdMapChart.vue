<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'
import * as echarts from 'echarts'
import { useMapGeoJson } from '@/composables/useMapGeoJson'

interface MapDataItem {
  name: string
  value: number
}

const props = defineProps<{
  data: MapDataItem[]
}>()

const chartRef = ref<HTMLElement | null>(null)
let chartInstance: echarts.ECharts | null = null

// 面板数据是广东省市级名称，必须配省级（440000）地图；
// 此前误用全国 china.json，市级名称一个都匹配不上（2026-12 审计修正）
const { geoJson, load: loadGdMap } = useMapGeoJson('广东', '/map-geojson/440000.json')

async function initChart() {
  if (!chartRef.value) return

  if (!geoJson.value) await loadGdMap()
  if (!geoJson.value) return

  chartInstance = echarts.init(chartRef.value)

  const yMax = Math.max(...props.data.map((item) => item.value))

  const option: echarts.EChartsCoreOption = {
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

  chartInstance.setOption(option)
}

function handleResize() {
  chartInstance?.resize()
}

watch(
  () => props.data,
  () => {
    if (chartInstance) {
      // dispose 后重建，避免对已有实例的 DOM 重复 echarts.init 触发警告
      chartInstance.dispose()
      chartInstance = null
      initChart()
    }
  },
  { deep: true }
)

onMounted(() => {
  initChart()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  chartInstance?.dispose()
  chartInstance = null
})
</script>

<template>
  <div ref="chartRef" class="w-full h-full" />
</template>
