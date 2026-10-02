/**
 * 大屏 ECharts 统一初始化 composable
 *
 * 解决问题：各页面重复编写 init/dispose/resize 逻辑，且硬编码轴样式。
 * 用法：
 *   const { chartRef, setOption } = useBigscreenChart()
 *   onMounted(() => setOption({ ... }))
 */
import { ref, onMounted, onUnmounted, type Ref } from 'vue'
import * as echarts from 'echarts'
import { darkEchartsTheme } from '@/utils/echarts-theme'
import { BS_COLORS, bsAxisLabel, bsAxisLine, bsSplitLine } from '@/config/bigscreenTokens'

let themeRegistered = false

function ensureTheme() {
  if (!themeRegistered) {
    echarts.registerTheme('bigscreen-dark', darkEchartsTheme)
    themeRegistered = true
  }
}

export interface BigscreenChartOptions {
  /** 是否在 mount 后延迟初始化（等待容器尺寸稳定） */
  delay?: number
}

export function useBigscreenChart(options?: BigscreenChartOptions) {
  const chartRef: Ref<HTMLElement | undefined> = ref()
  let instance: echarts.ECharts | null = null
  let pendingOption: echarts.EChartsOption | null = null
  let resizeObserver: ResizeObserver | null = null
  let initTimer: ReturnType<typeof setTimeout> | null = null

  function getInstance(): echarts.ECharts | null {
    return instance
  }

  function setOption(option: echarts.EChartsOption, notMerge = false) {
    if (instance) {
      instance.setOption(option, notMerge)
    } else {
      pendingOption = option
      tryInit()
    }
  }

  function tryInit() {
    if (instance || !chartRef.value) return
    ensureTheme()
    instance = echarts.init(chartRef.value, 'bigscreen-dark')
    if (pendingOption) {
      instance.setOption(pendingOption)
      pendingOption = null
    }
    // 容器尺寸变化时自动 resize（DatavContainer 缩放场景）
    resizeObserver = new ResizeObserver(() => {
      instance?.resize()
    })
    resizeObserver.observe(chartRef.value)
  }

  onMounted(() => {
    const delay = options?.delay ?? 60
    initTimer = setTimeout(tryInit, delay)
  })

  onUnmounted(() => {
    if (initTimer) {
      clearTimeout(initTimer)
      initTimer = null
    }
    resizeObserver?.disconnect()
    resizeObserver = null
    instance?.dispose()
    instance = null
  })

  return { chartRef, setOption, getInstance }
}

/**
 * 大屏通用 xAxis 配置（分类轴）
 */
export function bsCategoryAxis(data: string[], extra?: Record<string, unknown>) {
  return {
    type: 'category' as const,
    data,
    axisLabel: { ...bsAxisLabel },
    axisTick: { show: false },
    axisLine: { ...bsAxisLine },
    ...extra,
  }
}

/**
 * 大屏通用 yAxis 配置（数值轴）
 */
export function bsValueAxis(extra?: Record<string, unknown>) {
  return {
    type: 'value' as const,
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: { ...bsAxisLabel },
    splitLine: { ...bsSplitLine },
    ...extra,
  }
}

/**
 * 大屏通用 tooltip
 */
export function bsTooltip(trigger: 'axis' | 'item' = 'axis') {
  return {
    trigger,
    backgroundColor: 'rgba(10, 17, 40, 0.92)',
    borderColor: BS_COLORS.panelBorder,
    textStyle: { color: BS_COLORS.textSecondary, fontSize: 12 },
  }
}
