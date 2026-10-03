<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'
import * as echarts from 'echarts'

interface GeoCoordItem {
  name: string
  value: number
}

interface GeoCoordMap {
  [key: string]: [number, number]
}

const props = defineProps<{
  data: GeoCoordItem[]
  type: number // 1 for 派件, 2 for 寄件
  geoCoordMap: GeoCoordMap
}>()

const chartRef = ref<HTMLElement | null>(null)
let chartInstance: echarts.ECharts | null = null

async function initChart() {
  if (!chartRef.value) return

  // 动态导入中国地图数据
  const chinaGeoJson = await import('@/assets/geo/china.json')
  echarts.registerMap('china', chinaGeoJson.default as Parameters<typeof echarts.registerMap>[1])

  chartInstance = echarts.init(chartRef.value)

  const sData: echarts.SeriesOption[] = []
  const planePath = 'pin'

  function formtGCData(geoData: GeoCoordMap, data: GeoCoordItem[], srcNam: string, dest: boolean) {
    const tGeoDt: { coords: [number, number][] }[] = []
    if (dest) {
      for (let i = 0, len = data.length; i < len; i++) {
        if (srcNam !== data[i].name) {
          tGeoDt.push({
            coords: [geoData[srcNam], geoData[data[i].name]],
          })
        }
      }
    } else {
      for (let i = 0, len = data.length; i < len; i++) {
        if (srcNam !== data[i].name) {
          tGeoDt.push({
            coords: [geoData[data[i].name], geoData[srcNam]],
          })
        }
      }
    }
    return tGeoDt
  }

  function formtVData(geoData: GeoCoordMap, data: GeoCoordItem[], srcNam: string) {
    const tGeoDt: {
      name: string
      symbolSize: number
      itemStyle: { color: string }
      value: [number, number]
    }[] = []
    for (let i = 0, len = data.length; i < len; i++) {
      const tNam = data[i].name
      if (srcNam !== tNam) {
        tGeoDt.push({
          name: tNam,
          symbolSize: 2,
          itemStyle: { color: '#ffeb40' },
          value: geoData[tNam],
        })
      }
    }
    tGeoDt.push({
      name: srcNam,
      value: geoData[srcNam],
      symbolSize: 5,
      itemStyle: { color: '#2ef358' },
    })
    return tGeoDt
  }

  if (props.type === 2) {
    sData.push({
      type: 'lines',
      zlevel: 2,
      symbol: 'none',
      effect: {
        show: true,
        period: 1.5,
        trailLength: 0.5,
        color: '#2ef358',
        symbol: planePath,
        symbolSize: 6,
      },
      lineStyle: {
        color: '#2ef358',
        width: 1,
        opacity: 0.4,
        curveness: 0.2,
      },
      data: formtGCData(props.geoCoordMap, props.data, '珠海', true),
    })
  } else if (props.type === 1) {
    sData.push(
      {
        type: 'lines',
        zlevel: 2,
        effect: {
          show: true,
          period: 1.5,
          trailLength: 0.5,
          color: '#ffeb40',
          symbol: planePath,
          symbolSize: 6,
        },
        lineStyle: {
          color: '#ffeb40',
          width: 1,
          opacity: 0.4,
          curveness: 0.2,
        },
        data: formtGCData(props.geoCoordMap, props.data, '珠海', false),
      },
      {
        type: 'effectScatter',
        coordinateSystem: 'geo',
        zlevel: 2,
        rippleEffect: {
          period: 4,
          scale: 2.5,
          brushType: 'stroke',
        },
        symbol: 'none',
        symbolSize: 4,
        itemStyle: {
          color: '#fff',
        },
        data: formtVData(props.geoCoordMap, props.data, '珠海'),
      }
    )
  }

  const option: echarts.EChartsCoreOption = {
    tooltip: {
      trigger: 'item',
    },
    geo: {
      map: 'china',
      label: {
        show: true,
        position: 'insideLeft',
        color: 'white',
        fontSize: 10,
        emphasis: { show: true },
      },
      roam: true,
      silent: true,
      itemStyle: {
        areaColor: 'transparent',
        borderColor: '#0e94eb',
        shadowBlur: 10,
        shadowColor: '#0e94ea',
      },
      left: 10,
      right: 10,
    },
    series: sData,
  }

  chartInstance.setOption(option)
}

function handleResize() {
  chartInstance?.resize()
}

watch(
  () => [props.data, props.type],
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
