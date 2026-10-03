<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'
import * as echarts from 'echarts'

interface MapDataItem {
  name: string
  value: number
}

const props = defineProps<{
  data: MapDataItem[]
}>()

const chartRef = ref<HTMLElement | null>(null)
let chartInstance: echarts.ECharts | null = null

async function initChart() {
  if (!chartRef.value) return

  // 动态导入中国地图数据
  const chinaGeoJson = await import('@/assets/geo/china.json')
  echarts.registerMap('中国', chinaGeoJson.default as Parameters<typeof echarts.registerMap>[1])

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
        map: '中国',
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
      chartInstance.clear()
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
