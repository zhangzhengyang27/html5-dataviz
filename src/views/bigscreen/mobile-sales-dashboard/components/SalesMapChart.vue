<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import DatavPanel from '@/components/datav/DatavPanel.vue'
import DatavBorderBox from '@/components/datav/DatavBorderBox.vue'
import AppIcon from '@/components/common/AppIcon.vue'
import { logger } from '@/utils/logger'

const mapContainer = ref<HTMLDivElement | null>(null)
const isLoaded = ref(false)
const hasError = ref(false)

interface MapvglAPI {
  View: new (options: { map: unknown }) => { addLayer: (layer: unknown) => void }
  LineLayer: new (options: Record<string, unknown>) => { setData: (data: unknown[]) => void }
  LinePointLayer: new (options: Record<string, unknown>) => {
    setData: (data: unknown[]) => void
  } & {
    ANIMATION_TYPE_SMOOTH: string
    SHAPE_TYPE_CIRCLE: string
  }
}

interface MapvAPI {
  utilCityCenter: {
    getCenterByCityName: (city: string) => { lng: number; lat: number }
  }
  utilForceEdgeBundling: () => {
    nodes: (nodes: Array<{ x: number; y: number }>) => {
      edges: (
        edges: Array<{ source: number; target: number }>
      ) => () => Array<Array<{ x: number; y: number }>>
    }
  }
}

interface BMapWindow extends Window {
  initMap?: (options: Record<string, unknown>) => unknown
  darkStyle?: unknown
  mapvgl?: MapvglAPI
  mapv?: MapvAPI
  BMapGL?: unknown
}

const loadScript = (src: string): Promise<void> => {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`)
    if (existing) {
      resolve()
      return
    }
    const script = document.createElement('script')
    script.src = src
    script.async = true
    script.onload = () => resolve()
    script.onerror = () => reject(new Error(`加载脚本失败: ${src}`))
    document.head.appendChild(script)
  })
}

const initMap = async () => {
  if (!mapContainer.value) return

  const ak = import.meta.env.VITE_BAIDU_MAP_AK || 'G1LFyjrNGIkns5OfpZnrCGAKxpycPLwb'

  try {
    await loadScript(`https://api.map.baidu.com/api?type=webgl&v=1.0&ak=${ak}`)
    await loadScript('https://mapv.baidu.com/gl/examples/static/common.js')
    await loadScript('https://mapv.baidu.com/build/mapv.js')
    await loadScript('https://code.bdstatic.com/npm/mapvgl@1.0.0-beta.54/dist/mapvgl.min.js')
    await loadScript(
      'https://code.bdstatic.com/npm/mapvgl@1.0.0-beta.54/dist/mapvgl.threelayers.min.js'
    )

    const win = window as unknown as BMapWindow
    const initMapFn = win.initMap
    const darkStyle = win.darkStyle
    const mapvgl = win.mapvgl
    const mapv = win.mapv

    if (!initMapFn || !darkStyle || !mapvgl || !mapv) {
      throw new Error('地图相关库未加载完成')
    }

    const map = initMapFn({
      tilt: 0,
      center: [108.154518, 36.643346],
      zoom: 4,
      style: darkStyle,
    })

    const cities = [
      '北京',
      '天津',
      '上海',
      '重庆',
      '石家庄',
      '太原',
      '呼和浩特',
      '哈尔滨',
      '长春',
      '沈阳',
      '济南',
      '南京',
      '合肥',
      '杭州',
      '南昌',
      '福州',
      '郑州',
      '武汉',
      '长沙',
      '广州',
      '南宁',
      '西安',
      '银川',
      '兰州',
      '西宁',
      '乌鲁木齐',
      '成都',
      '贵阳',
      '昆明',
      '拉萨',
      '海口',
    ]

    const nodeData: Array<{ x: number; y: number }> = [{ x: 108.154518, y: 36.643346 }]
    const edgeData: Array<{ source: number; target: number }> = [{ source: 1, target: 0 }]

    for (let i = 1; i < 500; i++) {
      const cityCenter = mapv.utilCityCenter.getCenterByCityName(
        cities[Math.floor(Math.random() * cities.length)]
      )
      nodeData.push({
        x: cityCenter.lng - 5 + Math.random() * 10,
        y: cityCenter.lat - 5 + Math.random() * 10,
      })
      edgeData.push({ source: Math.floor(i * Math.random()), target: 0 })
    }

    const fbundling = mapv.utilForceEdgeBundling().nodes(nodeData).edges(edgeData)
    const results = fbundling()
    const lineData = results.map((line: Array<{ x: number; y: number }>) => ({
      geometry: {
        type: 'LineString' as const,
        coordinates: line.map((point) => [point.x, point.y]),
      },
    }))

    const view = new mapvgl.View({ map })
    const lineLayer = new mapvgl.LineLayer({
      color: 'rgba(55, 50, 250, 0.3)',
      blend: 'lighter',
    })
    view.addLayer(lineLayer)
    lineLayer.setData(lineData)

    const linePointLayer = new mapvgl.LinePointLayer({
      size: 8,
      speed: 10,
      color: 'rgba(255, 255, 0, 0.6)',
      animationType: mapvgl.LinePointLayer.ANIMATION_TYPE_SMOOTH,
      shapeType: mapvgl.LinePointLayer.SHAPE_TYPE_CIRCLE,
      blend: 'lighter',
    })
    view.addLayer(linePointLayer)
    linePointLayer.setData(lineData)

    isLoaded.value = true
  } catch (error) {
    logger.warn('地图初始化失败:', error)
    hasError.value = true
  }
}

let observer: IntersectionObserver | null = null

onMounted(() => {
  if (!mapContainer.value) return
  observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && !isLoaded.value && !hasError.value) {
          initMap()
          observer?.disconnect()
        }
      })
    },
    { threshold: 0.1 }
  )
  observer.observe(mapContainer.value)
})

onUnmounted(() => {
  observer?.disconnect()
})
</script>

<template>
  <DatavPanel title="全国销售流向" :border-box="DatavBorderBox" class="h-full">
    <div ref="mapContainer" class="relative w-full h-full rounded-lg overflow-hidden">
      <div
        v-if="hasError"
        class="absolute inset-0 flex flex-col items-center justify-center gap-3 text-text-secondary"
      >
        <AppIcon icon="ms:location_off" :size="48" />
        <span class="text-body-md">地图数据加载失败，请检查网络或 API Key</span>
      </div>
    </div>
  </DatavPanel>
</template>
