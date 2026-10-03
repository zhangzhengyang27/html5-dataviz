<template>
  <div class="w-full h-full bg-white rounded shadow-sm hover:shadow-md transition-shadow p-4">
    <div
      v-if="mapError"
      class="w-full h-full flex flex-col items-center justify-center text-gray-500 gap-4"
    >
      <AppIcon icon="ms:error" :size="48" class="text-red-400" />
      <span>地图数据加载失败</span>
      <button
        class="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded text-sm transition-colors"
        @click="loadMapData"
      >
        重新加载
      </button>
    </div>
    <div v-else-if="!mapReady" class="w-full h-full flex items-center justify-center text-gray-500">
      地图加载中...
    </div>
    <v-chart v-else class="w-full h-full" :option="MapOption" autoresize />
  </div>
</template>

<!--
  地图散点图组件
  功能：在中国地图上展示数据散点分布
  包含普通散点和高亮效果散点（Top N）
-->
<script setup>
import { ref, watch, computed, onMounted } from 'vue'
import { registerMap } from 'echarts/core'
import AppIcon from '@/components/common/AppIcon.vue'
import { useReportStore } from '@/stores/reportStore'

const reportStore = useReportStore()

const mapReady = ref(false)
const mapError = ref(false)

const MAP_CENTER = [104.195397, 35.86166]
const MAP_ZOOM = 1.2
const TOP_CITY_COUNT = 6
const SYMBOL_SIZE_DIVISOR = 15
// 本地 GeoJSON（原为 geo.datav.aliyun.com 外链，内网/离线不可用），datav 同源 schema
const MAP_URL = '/map-geojson/china.json'

const convertData = (data, geo) => {
  if (!data?.length || !geo) return []

  return data
    .map((item) => {
      const { name, value } = item
      const coord = geo[name]
      if (!coord) return null

      return {
        name,
        value: [...coord, value],
      }
    })
    .filter(Boolean)
}

const getSymbolSize = (val) => {
  return Array.isArray(val) && val.length > 2 ? Math.max(val[2] / SYMBOL_SIZE_DIVISOR, 6) : 6
}

const mapData = computed(() => reportStore.mapData || {})

const MapOption = ref({
  title: {
    text: '全国主要城市数据分布',
    left: 'center',
    top: 10,
    textStyle: {
      fontSize: 16,
      color: '#333',
    },
  },
  tooltip: {
    trigger: 'item',
    formatter: (params) => {
      if (!Array.isArray(params.value)) return params.name
      return `${params.name}<br />数值：${params.value[2]}`
    },
  },
  geo: {
    map: 'china',
    roam: true,
    center: MAP_CENTER,
    zoom: MAP_ZOOM,
    itemStyle: {
      areaColor: '#f3f3f3',
      borderColor: '#d1d1d1',
    },
    emphasis: {
      itemStyle: {
        areaColor: '#e6e6e6',
      },
    },
  },
  series: [
    {
      name: '数据分布',
      type: 'scatter',
      coordinateSystem: 'geo',
      data: [],
      symbolSize: getSymbolSize,
      encode: {
        value: 2,
      },
      label: {
        show: false,
      },
      itemStyle: {
        color: '#3398DB',
      },
      emphasis: {
        label: {
          show: true,
          formatter: '{b}',
        },
      },
    },
    {
      name: 'Top 城市',
      type: 'effectScatter',
      coordinateSystem: 'geo',
      data: [],
      symbolSize: getSymbolSize,
      encode: {
        value: 2,
      },
      showEffectOn: 'render',
      rippleEffect: {
        brushType: 'stroke',
      },
      label: {
        formatter: '{b}',
        position: 'right',
        show: true,
        color: '#333',
      },
      itemStyle: {
        color: '#f8726b',
        shadowBlur: 10,
        shadowColor: '#333',
      },
      emphasis: {
        scale: true,
      },
      zlevel: 1,
    },
  ],
})

function updateMapData(newMapData) {
  if (!mapReady.value || !newMapData?.data?.length || !newMapData?.geo) return

  const { data, geo } = newMapData
  const convertedData = convertData(data, geo)

  MapOption.value.series[0].data = convertedData

  const sortedData = [...data].sort((a, b) => (b.value || 0) - (a.value || 0))
  MapOption.value.series[1].data = convertData(sortedData, geo).slice(0, TOP_CITY_COUNT)
}

watch(mapData, updateMapData, { immediate: true })
watch(mapReady, () => updateMapData(mapData.value))

async function loadMapData() {
  mapError.value = false
  mapReady.value = false
  try {
    const response = await fetch(MAP_URL)
    if (!response.ok) throw new Error('地图数据加载失败')
    const chinaJson = await response.json()
    registerMap('china', chinaJson)
    mapReady.value = true
  } catch {
    mapError.value = true
  }
}

onMounted(() => {
  loadMapData()
})
</script>
