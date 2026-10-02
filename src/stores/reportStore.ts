import { defineStore } from 'pinia'

/** 静态站直连 public/ 下的报表 JSON（主项目原经 /api 前缀请求导致 404，此处已修复） */
async function fetchStaticJson<T>(path: string): Promise<T> {
  const response = await fetch(path)
  if (!response.ok) {
    throw new Error(`${path} 加载失败: HTTP ${response.status}`)
  }
  return (await response.json()) as T
}

interface ReportLoading {
  reportData: boolean
  wordCloudData: boolean
  mapData: boolean
}

interface ReportErrors {
  reportData: string | null
  wordCloudData: string | null
  mapData: string | null
}

export const useReportStore = defineStore('xiaoye-report', {
  state: () => ({
    reportData: {} as Record<string, unknown>,
    wordCloudData: [] as unknown[],
    mapData: {} as Record<string, unknown>,
    loading: {
      reportData: false,
      wordCloudData: false,
      mapData: false,
    } as ReportLoading,
    errors: {
      reportData: null,
      wordCloudData: null,
      mapData: null,
    } as ReportErrors,
  }),

  getters: {
    isLoading: (state) => {
      return Object.values(state.loading).some((v) => v === true)
    },
    hasError: (state) => {
      return Object.values(state.errors).some((v) => v !== null)
    },
  },

  actions: {
    /**
     * 加载报表数据。内置并发保护：若已有同名加载进行中则直接返回，
     * 避免重复请求；用户主动重试时仍可正常触发（此时 loading 为 false）。
     */
    async loadReportData() {
      if (this.loading.reportData) return
      this.loading.reportData = true
      this.errors.reportData = null
      try {
        const data = await fetchStaticJson<Record<string, unknown>>('/report/data.json')
        this.reportData = data || {}
      } catch (error) {
        this.errors.reportData = error instanceof Error ? error.message : '报表数据加载失败'
        throw error
      } finally {
        this.loading.reportData = false
      }
    },

    /**
     * 加载词云数据。并发保护同上。
     */
    async loadWordCloudData() {
      if (this.loading.wordCloudData) return
      this.loading.wordCloudData = true
      this.errors.wordCloudData = null
      try {
        const data = await fetchStaticJson<unknown[]>('/report/wordCloud.json')
        this.wordCloudData = data || []
      } catch (error) {
        this.errors.wordCloudData = error instanceof Error ? error.message : '词云数据加载失败'
        throw error
      } finally {
        this.loading.wordCloudData = false
      }
    },

    /**
     * 加载地图散点数据。并发保护同上。
     */
    async loadMapData() {
      if (this.loading.mapData) return
      this.loading.mapData = true
      this.errors.mapData = null
      try {
        const data = await fetchStaticJson<Record<string, unknown>>('/report/scatter.json')
        this.mapData = data || {}
      } catch (error) {
        this.errors.mapData = error instanceof Error ? error.message : '地图数据加载失败'
        throw error
      } finally {
        this.loading.mapData = false
      }
    },

    clearErrors() {
      this.errors.reportData = null
      this.errors.wordCloudData = null
      this.errors.mapData = null
    },
  },
})
