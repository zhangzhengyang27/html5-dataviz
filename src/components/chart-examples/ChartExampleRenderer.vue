<script setup lang="ts">
import { ref, computed, watch, nextTick, onUnmounted } from 'vue'
import type { ChartExample } from '@/types/chart-examples'
import AppIcon from '@/components/common/AppIcon.vue'
import AppButton from '@/components/common/AppButton.vue'
import VueSfcRenderer from './VueSfcRenderer.vue'
import { theme as colorTheme } from '@/composables/useTheme'

const props = withDefaults(
  defineProps<{
    example: ChartExample
    showToolbar?: boolean
  }>(),
  {
    showToolbar: true,
  }
)

const loading = ref(true)
const error = ref<string | null>(null)
const isFullscreen = ref(false)
const sfcRendererRef = ref<InstanceType<typeof VueSfcRenderer> | null>(null)

/* ─── Unified renderers for optionCode / initCode mode ─── */

const chartContainerRef = ref<HTMLDivElement | null>(null)
let chartInstance: unknown = null
let antvPlotInstance: unknown = null
// 桥接官方脚本异步取数失败的 window 监听（渲染新示例/卸载时移除旧监听）
let activeRejectionHandler: ((e: PromiseRejectionEvent) => void) | null = null

function cleanupChart() {
  if (chartInstance && typeof (chartInstance as { destroy?: () => void }).destroy === 'function') {
    ;(chartInstance as { destroy(): void }).destroy()
  }
  if (
    antvPlotInstance &&
    typeof (antvPlotInstance as { destroy?: () => void }).destroy === 'function'
  ) {
    ;(antvPlotInstance as { destroy(): void }).destroy()
  }
  chartInstance = null
  antvPlotInstance = null
}

/** 官方示例的取数语义：绝对路径直取，相对路径挂到本地 /echarts-data */
async function fetchJson(path: string): Promise<unknown> {
  const url = /^https?:\/\//.test(path) || path.startsWith('/') ? path : `/echarts-data/${path}`
  const r = await fetch(url)
  if (!r.ok) throw new Error(`加载资源失败: ${url} (${r.status})`)
  return r.json()
}

async function loadScript(src: string): Promise<void> {
  const m = await import('@/chart-examples/loadScript')
  await m.loadScript(src)
}

/**
 * echarts option 求值（echarts-option / echarts-api-async 两类兜底条目）。
 * 官方 optionCode 常是多语句脚本（var 声明、fetch().then()、直接 myChart.setOption 等），
 * 不能用 `return (code)` 的表达式包装——需注入上下文按脚本执行；
 * 若脚本以 `option = {...}` 收尾则取其值回填，返回 Promise 的（自带异步 setOption）由脚本全权负责。
 */
async function renderEchartsOption(gen: number) {
  const container = chartContainerRef.value
  if (!container) return
  // GL 示例必须在 init 前完成扩展注册（globe/lines3D/flowGL 等系列不在核心包里）
  if (props.example.requiresGl) await import('echarts-gl')
  if (gen !== renderSeq) return
  const echarts = await import('echarts')
  // requiresMap 条目的地图注册责任在宿主（官方脚本自身不含 registerMap），
  // 预注册 china + world 两张常用图，条目用不到的注册会被 echarts 忽略
  if (props.example.requiresMap) {
    for (const [name, file] of [
      ['china', '/map-geojson/china.json'],
      ['world', '/map-geojson/world.json'],
    ] as const) {
      try {
        const geo = await fetchJson(file)
        if (gen !== renderSeq) return
        echarts.registerMap(name, geo as never)
      } catch {
        // 单张地图注册失败不阻断渲染：条目可能只用另一张或自备地理数据
      }
    }
  }
  // 跟随站点主题初始化：ECharts 内置 dark 主题会同时调整坐标轴/标题/图例对比度
  const chart = echarts.init(container, colorTheme.value === 'dark' ? 'dark' : undefined)
  if (gen !== renderSeq) {
    // 已被更新一轮渲染顶替：销毁本实例，避免同容器重复 init 与实例泄漏
    chart.dispose()
    return
  }
  chartInstance = chart

  // 官方脚本的异步取数链（fetch().then(...)）在求值返回后才执行，
  // 其失败表现为未处理 rejection 而非同步异常——桥接到错误态可见
  if (activeRejectionHandler) window.removeEventListener('unhandledrejection', activeRejectionHandler)
  const onUnhandledRejection = (e: PromiseRejectionEvent) => {
    const msg = String((e.reason as Error)?.message ?? e.reason ?? '')
    // 仅渲染进行中认领：避免应用其他地方的 rejection 误伤当前示例的错误态
    if (loading.value && /echarts-data|Failed to fetch|加载资源失败|not exists/i.test(msg) && !error.value) {
      error.value = `示例数据加载失败: ${msg}`
    }
  }
  window.addEventListener('unhandledrejection', onUnhandledRejection)
  activeRejectionHandler = onUnhandledRejection

  // ecStat / ecSimpleTransform / ecSimpleOptionPlayer 是裸全局依赖的官方扩展库，
  // 官方脚本直接引用，需在求值前经 loadScript 挂到 window（loadScript 对同 src 幂等）
  const code = props.example.optionCode ?? ''
  if (/ecStat/.test(code)) await loadScript('/echarts-data/lib/ecStat.min.js')
  if (/ecSimpleTransform/.test(code)) await loadScript('/echarts-data/lib/ecSimpleTransform.js')
  if (/ecSimpleOptionPlayer/.test(code))
    await loadScript('/echarts-data/lib/ecSimpleOptionPlayer.min.js')
  if (gen !== renderSeq) {
    chart.dispose()
    return
  }

  let option: unknown
  if (props.example.optionCode) {
    const fn = new Function(
      'echarts',
      'myChart',
      'setOption',
      'fetchJson',
      'loadScript',
      'registerMap',
      'registerTransform',
      'ROOT_PATH',
      'console',
      '"use strict";\n' +
        'var option;\n' +
        props.example.optionCode +
        '\n;return (typeof option !== "undefined" && option !== null && typeof option.then !== "function") ? option : undefined;'
    ) as (...args: unknown[]) => unknown
    option = await fn(
      echarts,
      chart,
      (opt: unknown) => chart.setOption(opt as Record<string, unknown>),
      fetchJson,
      loadScript,
      (name: string, geoJson: unknown) => echarts.registerMap(name, geoJson as never),
      (t: unknown) => echarts.registerTransform(t as never),
      '/echarts-data',
      console
    )
  }
  if (gen !== renderSeq) {
    chart.dispose()
    return
  }
  if (option) {
    chart.setOption(option as Record<string, unknown>, true)
  }

  if (props.example.initCode) {
    const initFn = new Function(
      'chart',
      'echarts',
      'option',
      'myChart',
      'fetchJson',
      '"use strict";\n' + props.example.initCode
    )
    initFn(chart, echarts, option, chart, fetchJson)
  }
}

async function renderAntvConfig(gen: number) {
  const container = chartContainerRef.value
  if (!container) return
  const g2plot = await import('@antv/g2plot')
  if (gen !== renderSeq) return
  let payload: { plotClass?: string; options?: Record<string, unknown> } = {}
  if (props.example.optionCode) {
    // 官方 antv 脚本主流是函数体形态（`return { plotClass, options }`），按函数体执行；
    // 少数条目是无 return 的裸对象字面量，按表达式求值。
    // `return (code)` 的表达式包装对 return 语句必然语法错误，故必须二分。
    const code = props.example.optionCode.trim()
    const fn =
      code.startsWith('return') || code.includes('\nreturn')
        ? new Function('console', '"use strict";\n' + code)
        : new Function('"use strict"; return (' + code + ')')
    payload = (fn as (...args: unknown[]) => undefined)?.(console) ?? {}
  }
  // 失败必须可见（统一错误面板），静默返回会让用户面对无解释的空白画布
  if (!payload.plotClass) throw new Error('antv-config 条目缺少 plotClass 字段')
  const PlotClass = (g2plot as Record<string, unknown>)[payload.plotClass] as
    | (new (el: HTMLElement, opts: Record<string, unknown>) => { render(): void; destroy(): void })
    | undefined
  if (!PlotClass) throw new Error(`未知的 G2Plot 类型: ${payload.plotClass}`)
  if (!payload.options) throw new Error(`antv-config 条目 ${payload.plotClass} 缺少 options 配置`)
  const plotOptions =
    colorTheme.value === 'dark'
      ? { ...payload.options, theme: 'dark' }
      : payload.options
  antvPlotInstance = new PlotClass(container, plotOptions)
  ;(antvPlotInstance as { render(): void }).render()
}

/* ─── Main render dispatcher ─── */

/**
 * 类型优先路由：echarts/antv 三种已知类型一律走本职 optionCode 链路，
 * 即使迁移遗留的双格式里还带了 componentCode（曾把 54 个兜底条目全部劫持进
 * SFC 编译链，导致渲染空白 + "缺失 componentPath" 徽章）；
 * SFC 编译仅服务于显式 component 类型（8 个 antv 条目）。
 */
const OPTION_KINDS = ['option', 'api-async', 'antv-config'] as const

const usesSfc = computed(() => {
  const e = props.example
  if (!e.componentCode) return false
  if ((OPTION_KINDS as readonly string[]).includes(e.loaderKind) && e.optionCode) return false
  return true
})

// 渲染代次：示例切换/刷新都会开新一轮渲染，在飞的旧渲染在各 await 续体处比对代次
// 自弃（dispose 自己创建的实例、不写 error/loading），保证"最后请求胜出"——
// 否则快速切换示例会实例泄漏、互相覆盖甚至把成功渲染顶成错误态。
let renderSeq = 0

async function renderExample() {
  const gen = ++renderSeq
  loading.value = true
  error.value = null

  try {
    if (usesSfc.value) {
      // Vue SFC rendering is delegated to VueSfcRenderer
      return
    }

    if (props.example.optionCode) {
      cleanupChart()
      switch (props.example.loaderKind) {
        case 'option':
        case 'api-async':
          await renderEchartsOption(gen)
          break
        case 'antv-config':
          await renderAntvConfig(gen)
          break
        default:
          throw new Error(`未知的 loaderKind: ${props.example.loaderKind}`)
      }
    } else {
      throw new Error('该示例暂无渲染代码')
    }
  } catch (e) {
    if (gen !== renderSeq) return
    const msg = e instanceof Error ? e.message : String(e)
    const stack = e instanceof Error ? e.stack : ''
    console.error('[ChartExampleRenderer] render error:', msg, stack)
    error.value = msg + (stack ? '\n' + stack : '')
  } finally {
    if (gen === renderSeq) {
      loading.value = false
    }
  }
}

function refresh() {
  if (!props.example?.id) return
  cleanupChart()
  sfcRendererRef.value?.refresh()
  nextTick(renderExample)
}

defineExpose({
  refresh,
})

function toggleFullscreen() {
  isFullscreen.value = !isFullscreen.value
}

function downloadCode() {
  const code = props.example?.componentCode || props.example?.optionCode || ''
  if (!code) return
  const blob = new Blob([code], { type: 'text/plain;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `${props.example.title || props.example.id}.vue`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

watch(
  () => props.example?.id,
  () => {
    cleanupChart()
    nextTick(renderExample)
  },
  { immediate: true }
)

onUnmounted(() => {
  cleanupChart()
  if (activeRejectionHandler) {
    window.removeEventListener('unhandledrejection', activeRejectionHandler)
    activeRejectionHandler = null
  }
})
</script>

<template>
  <div class="renderer-root" :class="{ 'renderer-root--fullscreen': isFullscreen }">
    <div v-if="isFullscreen" class="renderer-backdrop" @click="toggleFullscreen" />
    <div v-if="showToolbar" class="renderer-toolbar">
      <AppButton class="renderer-tool-btn" title="刷新" @click.stop="refresh">
        <AppIcon icon="ms:refresh" :size="14" />
      </AppButton>
      <AppButton class="renderer-tool-btn" title="下载源码" @click.stop="downloadCode">
        <AppIcon icon="ms:download" :size="14" />
      </AppButton>
      <AppButton class="renderer-tool-btn" title="全屏预览" @click.stop="toggleFullscreen">
        <AppIcon v-if="!isFullscreen" icon="ms:fullscreen" :size="14" />
        <AppIcon v-else icon="ms:fullscreen-exit" :size="14" />
      </AppButton>
    </div>

    <div class="renderer-stage">
      <!-- 容器常驻 DOM：renderExample 在 loading=true 时同步执行，
           若容器走条件分支则 ref 恒为 null，echarts/antv 初始化会静默跳过 -->
      <div v-show="!usesSfc" ref="chartContainerRef" class="chart-container" />
      <VueSfcRenderer
        v-if="usesSfc"
        ref="sfcRendererRef"
        :source="{
          raw: example.componentCode!,
          componentPath: `json/${example.library}/${example.id}.vue`,
        }"
        :demo-id="example.id"
        @error="(msg) => (error = msg)"
      >
        <template #loading>
          <div class="renderer-state">正在编译组件...</div>
        </template>
        <template #fallback="{ error: sfcError }">
          <div class="renderer-state renderer-state--error">{{ sfcError }}</div>
        </template>
      </VueSfcRenderer>
      <div v-if="loading" class="renderer-state">正在加载图表...</div>
      <div v-else-if="error" class="renderer-state renderer-state--error">{{ error }}</div>
    </div>
  </div>
</template>

<style scoped>
.renderer-root {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: inherit;
}

.renderer-root--fullscreen {
  position: fixed;
  inset: 0;
  z-index: 200;
  padding: 32px;
  background: rgb(var(--color-background-rgb));
  display: flex;
  flex-direction: column;
}

.renderer-backdrop {
  position: absolute;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  z-index: -1;
}

.renderer-toolbar {
  position: absolute;
  top: 10px;
  right: 10px;
  display: flex;
  align-items: center;
  gap: 4px;
  z-index: 10;
  opacity: 0;
  transition: opacity 0.2s ease;
}

.renderer-root:hover .renderer-toolbar,
.renderer-root--fullscreen .renderer-toolbar {
  opacity: 1;
}

.renderer-tool-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  border: none;
  border-radius: 6px;
  background: rgb(var(--color-surface-rgb) / 0.9);
  color: rgb(var(--color-text-secondary-rgb));
  cursor: pointer;
  transition:
    background-color 0.15s ease,
    color 0.15s ease,
    box-shadow 0.15s ease;
}

.renderer-tool-btn:hover {
  background: rgb(var(--color-surface-rgb));
  color: rgb(var(--color-text-rgb));
  box-shadow: 0 2px 8px rgb(var(--color-shadow-rgb) / 0.12);
}

.renderer-stage {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: inherit;
}

.renderer-root--fullscreen .renderer-stage {
  border-radius: 16px;
  background: rgb(var(--color-surface-rgb));
  border: 1px solid rgb(var(--color-border-glass-rgb) / var(--color-border-glass-alpha, 1));
  overflow: hidden;
  padding: 16px;
  min-height: 0;
}

.renderer-state {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgb(var(--color-text-rgb) / 0.7);
  font-size: 14px;
  text-align: center;
  padding: 16px;
}

.renderer-state--error {
  color: rgb(var(--color-error-rgb));
}

.chart-container {
  width: 100%;
  height: 100%;
}
</style>
