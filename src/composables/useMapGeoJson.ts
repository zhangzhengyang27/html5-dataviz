import { ref } from 'vue'
import * as echarts from 'echarts'

interface GeoJsonData {
  type: string
  features?: unknown[]
}

function isValidGeoJson(data: unknown): data is GeoJsonData {
  const candidate = data as GeoJsonData
  return (
    typeof data === 'object' &&
    data !== null &&
    'type' in data &&
    candidate.type === 'FeatureCollection' &&
    Array.isArray(candidate.features) &&
    (candidate.features as unknown[]).length > 0
  )
}

async function fetchGeoJson(url: string): Promise<GeoJsonData> {
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`地图数据请求失败: ${response.status} ${response.statusText}`)
  }
  const data = await response.json()
  if (!isValidGeoJson(data)) {
    throw new Error('地图数据格式无效')
  }
  return data
}

/**
 * 地图 GeoJSON 加载与注册 Composable
 * 支持主 URL 和 fallback URL，自动调用 echarts.registerMap
 *
 * 内置竞态保护：若短时间内多次调用 load()，仅最新一次调用的结果会生效，
 * 避免快速切换地图时旧请求覆盖新请求的结果。
 */
export function useMapGeoJson(mapName: string, primaryUrl: string, fallbackUrl?: string) {
  const geoJson = ref<GeoJsonData | null>(null)
  const error = ref<Error | null>(null)
  const isLoading = ref(false)
  // 每次 load() 递增的请求 id，用于丢弃过期请求的结果
  let loadId = 0

  async function load() {
    const currentLoadId = ++loadId
    isLoading.value = true
    error.value = null
    geoJson.value = null

    const urls = fallbackUrl ? [primaryUrl, fallbackUrl] : [primaryUrl]
    let lastError: Error | null = null

    for (const url of urls) {
      try {
        const data = await fetchGeoJson(url)
        // 竞态保护：若期间已有新的 load() 调用，丢弃本次结果
        if (currentLoadId !== loadId) return
        echarts.registerMap(mapName, data as Parameters<typeof echarts.registerMap>[1])
        geoJson.value = data
        isLoading.value = false
        return
      } catch (err) {
        // 竞态保护：若已有新调用，不更新错误状态
        if (currentLoadId !== loadId) return
        lastError = err instanceof Error ? err : new Error(String(err))
      }
    }

    if (currentLoadId !== loadId) return
    error.value = lastError
    isLoading.value = false
  }

  return {
    geoJson,
    error,
    isLoading,
    load,
  }
}
