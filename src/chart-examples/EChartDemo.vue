<script setup lang="ts">
/**
 * EChartDemo — echarts 本地示例的统一渲染容器（294 个 SFC 的执行契约）
 *
 * 职责（2026-10 重设计）：
 *  1. 承载 <v-chart>（vue-echarts，manual-update + autoresize）；
 *  2. 以三种受支持的模式执行示例逻辑：静态 option / onReady 异步钩子 / setup 业务钩子；
 *  3. 为示例提供统一上下文 ctx（echarts、myChart 延迟代理、loadScript、fetchJson 等）；
 *  4. 加载中 / 渲染失败（可重试）两种运行态的呈现。
 *
 * 契约稳定性：option/onReady/setup/scripts 的语义被 294 个生成 SFC 依赖，
 * 只能收紧不能变更；optionCode/code 字符串执行路径已退役，但 `gl` 属性仍被
 * 18 个直链 + 41 个 fallback ECharts GL 示例使用，用来在创建实例前完成 echarts-gl 注册。
 */
import { ref, onMounted, onBeforeUnmount, nextTick, type Ref } from 'vue'
import VChart from 'vue-echarts'
import * as echarts from 'echarts'
import AppIcon from '@/components/common/AppIcon.vue'
import AppButton from '@/components/common/AppButton.vue'
import { theme } from '@/composables/useTheme'
import { ECHARTS_DATA_ROOT, installEchartsFallbackShims } from './echarts/fallback-shims'
import { installEchartsGlCompatLayouts } from './echarts/gl-compat'

// 必须在 v-chart 子组件 init 之前进入 ECharts 的 layout 注册表；
// 放在 onMounted 里的 registerLayout 对首个 setOption 不生效。
installEchartsGlCompatLayouts()
import type VChartType from 'vue-echarts'

export interface ChartContext {
  echarts: typeof echarts
  /** 底层 ECharts 实例的代理，支持 myChart.setOption / getOption / on / resize 等 */
  myChart: Record<string, unknown>
  setOption: (opt: Record<string, unknown>, opts?: unknown) => void
  registerTransform: (transform: unknown) => void
  registerMap: (name: string, geoJson: unknown) => void
  loadScript: (src: string) => Promise<void>
  fetchJson: (path: string) => Promise<unknown>
}

/** 示例业务逻辑入口：接收统一上下文，内部自行调用 setOption / 绑定事件；可返回清理函数（如清除定时器） */
export type ChartSetup = (ctx: ChartContext) => void | Promise<void | (() => void)>

const props = defineProps<{
  /** 静态 option 对象（支持 Ref 自动解包） */
  option?: Record<string, unknown> | Ref<Record<string, unknown>>
  /** 异步初始化钩子：返回最终 option */
  onReady?: (ctx: ChartContext) => Promise<Record<string, unknown> | void> | Record<string, unknown> | void
  /** 示例业务逻辑钩子：在实例就绪后调用，统一承接 onMounted 内的差异代码 */
  setup?: ChartSetup
  /** 执行前需要预加载的本地脚本（/echarts-data/lib/...） */
  scripts?: string[]
  /**
   * 是否在创建图表实例前注册 echarts-gl。
   * 直链 18 个 + fallback 41 个 GL 示例以 `<EChartDemo ... gl />` 调用；缺这个
   * 属性时 v-chart 会先用纯 canvas 初始化，随后 setOption 里的 globe/map3D 等
   * 系列找不到渲染器，冷启动就只剩底色或文字（先打开其它 GL 页反而正常，
   * 是注册顺序副作用）。
   */
  gl?: boolean
}>()

const emit = defineEmits<{ error: [message: string] }>()

// fallback 里的 geo/series map 是 ECharts 4/5 时代的“内置地图”，ECharts 6 已移除；
// 按需从本地 echarts-data 注册，且只扫描 option 的 map 声明，不遍历数据数组。
const MAP_ASSET_NAMES = new Set(['world', 'china'])
const mapLoads = new Map<string, Promise<void>>()

function collectOptionMapNames(option: unknown): string[] {
  if (!option || typeof option !== 'object') return []
  const names = new Set<string>()
  const add = (value: unknown) => {
    if (typeof value === 'string' && MAP_ASSET_NAMES.has(value)) names.add(value)
  }
  const optionRecord = option as Record<string, unknown>
  add(optionRecord.map)
  const visitGeo = (geo: unknown) => {
    if (Array.isArray(geo)) geo.forEach(visitGeo)
    else if (geo && typeof geo === 'object') add((geo as Record<string, unknown>).map)
  }
  // 官方 GL 示例把地图挂在 geo3D 上，不能只扫 2D geo
  visitGeo(optionRecord.geo)
  visitGeo(optionRecord.geo3D)
  visitGeo(optionRecord.map3D)
  const series = optionRecord.series
  if (Array.isArray(series)) {
    for (const item of series) {
      if (item && typeof item === 'object') add((item as Record<string, unknown>).map)
    }
  }
  return [...names]
}

async function ensureOptionMaps(option: unknown): Promise<void> {
  const names = collectOptionMapNames(option)
  if (!names.length) return
  await Promise.all(
    names.map(async (name) => {
      try {
        if (typeof echarts.getMap === 'function' && echarts.getMap(name)) return
        let load = mapLoads.get(name)
        if (!load) {
          load = fetch(`${ECHARTS_DATA_ROOT}/data/asset/geo/${name}.json`)
            .then((res) => {
              if (!res.ok) throw new Error(`地图 ${name} HTTP ${res.status}`)
              return res.json()
            })
            .then((geoJson) => {
              echarts.registerMap(name, geoJson as never)
            })
            .catch((err) => {
              // 注册失败仍然放行 setOption，让示例自己显示错误，避免静默吞掉
              console.warn('[EChartDemo] register map failed:', name, err)
              mapLoads.delete(name)
            })
          mapLoads.set(name, load)
        }
        await load
      } catch (err) {
        console.warn('[EChartDemo] ensure map failed:', name, err)
      }
    })
  )
}

let optionPending = false
let pendingAppends: unknown[] = []

function flushPendingAppends(): void {
  // onReady 的 myChart 代理必须落到 ECharts 原始实例；vue-echarts 组件虽然
  // 暴露了同名方法，但内部 manual-update 下并不会替我们转发，曾导致
  // 41 个 fallback GL 页实例存在却没有 canvas。
  const c = resolveInstance()
  if (!c || typeof c.appendData !== 'function') return
  for (const payload of pendingAppends) c.appendData(payload as never)
  pendingAppends = []
}

function applyOption(option: unknown, opts?: unknown): void {
  const c = resolveInstance()
  if (!c || typeof c.setOption !== 'function') return
  if (props.onReady) {
    // onReady 是 fallback 脚本路径；地图注册完成后才能安全 setOption。
    // 对巨大数据也只做 option 级别的 map 扫描，不遍历 data。
    optionPending = true
    void ensureOptionMaps(option)
      .then(() => {
        c.setOption(option as never, opts as never)
        optionPending = false
        flushPendingAppends()
      })
      .catch((err) => {
        // 不能让 GL 系列的 setOption 异常静默消失：生产端也要留下可定位的日志，
        // 否则页面只剩一个已 init 但无 painter 的空容器。
        console.error('[EChartDemo] setOption failed', err)
        optionPending = false
        flushPendingAppends()
      })
    return
  }
  c.setOption(option as never, opts as never)
}

function appendData(payload: unknown): void {
  const c = resolveInstance()
  if (!c || optionPending) {
    // 地图异步注册期间，示例的 XHR 可能先回来；等首个 setOption 完成再 flush，
    // 否则 appendData 会找不到 series（getSeriesByIndex undefined）。
    pendingAppends.push(payload)
    return
  }
  if (typeof c.appendData === 'function') c.appendData(payload as never)
}

type VChartInstance = InstanceType<typeof VChartType>
const chartRef = ref<VChartInstance | null>(null)
const loading = ref(true)
const error = ref<string | null>(null)
// setup 返回的清理函数（如清除 setInterval/setTimeout），重试与卸载时统一调用
let cleanupFn: (() => void) | null = null

type AnyFn = (...args: unknown[]) => unknown

/** 解析 vue-echarts 暴露的底层实例（chartRef.value.chart 即为 ECharts 实例） */
function resolveInstance(): VChartInstance['chart'] | null {
  const c = chartRef.value
  return c?.chart ?? null
}

/**
 * 有界等待实例就绪：v-chart 挂载与 ECharts init 存在异步间隙，
 * 单次 nextTick 探测曾是"图表实例未初始化"竞态的来源；改为轮询直至超时。
 */
async function waitForInstance(timeoutMs = 1500): Promise<VChartInstance['chart'] | null> {
  const stepMs = 32
  for (let waited = 0; waited < timeoutMs; waited += stepMs) {
    await nextTick()
    const instance = resolveInstance()
    if (instance) return instance
    await new Promise((resolve) => setTimeout(resolve, stepMs))
  }
  return resolveInstance()
}

/** 延迟解析代理：保持与原示例 myChart 的访问语义一致（实例就绪前调用返回 no-op） */
function buildMyChartProxy(): Record<string, unknown> {
  return new Proxy(
    {},
    {
      get(_t, prop) {
        const instance = resolveInstance()
        if (!instance) {
          console.warn('[EChartDemo] myChart.' + String(prop) + ' 实例尚未就绪')
          return () => undefined
        }
        if (prop === 'setOption') {
          // 走 vue-echarts 实例、默认 merge，不强制 notMerge
          return (opt: unknown, opts?: unknown) => applyOption(opt, opts)
        }
        if (prop === 'appendData') return (payload: unknown) => appendData(payload)
        if (prop === 'getOption') return () => instance.getOption()
        if (prop === 'resize') return () => instance.resize()
        if (prop === 'on') return (...a: unknown[]) => (instance.on as AnyFn)(...a)
        if (prop === 'off') return (...a: unknown[]) => (instance.off as AnyFn)(...a)
        if (prop === 'dispose') return () => instance.dispose()
        const v = (instance as unknown as Record<string, unknown>)[prop as string]
        return typeof v === 'function' ? (v as AnyFn).bind(instance) : v
      },
    }
  )
}

function buildContext(): ChartContext {
  return {
    echarts,
    myChart: buildMyChartProxy(),
    setOption: (opt, opts?) => applyOption(opt, opts),
    registerTransform: (t) => echarts.registerTransform(t as never),
    registerMap: (name, geoJson) => echarts.registerMap(name, geoJson as never),
    loadScript: async (src: string) => {
      const { loadScript } = await import('./loadScript')
      await loadScript(src)
    },
    fetchJson: async (path: string) => {
      const r = await fetch('/echarts-data' + path)
      if (!r.ok) throw new Error(`加载资源失败: ${path} (${r.status})`)
      return r.json()
    },
  }
}

function normalizeOption(): Record<string, unknown> | null {
  const o = props.option
  if (!o) return null
  if (typeof o === 'object' && 'value' in o) {
    const maybeRef = o as Ref<Record<string, unknown>>
    return maybeRef.value ?? (o as Record<string, unknown>)
  }
  return o as Record<string, unknown>
}

async function run() {
  // 重试场景：先清掉上一轮 setup 的定时器/事件，避免叠加
  cleanupFn?.()
  cleanupFn = null
  loading.value = true
  error.value = null
  try {
    // fallback SFC 从官方脚本原样迁移，依赖 ROOT_PATH/SimplexNoise/app 等全局；
    // 在实例就绪和 onReady 执行前安装，避免首帧就抛 ReferenceError。
    installEchartsFallbackShims()

    // GL 注册必须先于 waitForInstance：v-chart 的 init 会锁定 canvas 渲染器，
    // 后注册 echarts-gl 时部分系列（globe/map3D/graphGL）不会重新接管。
    if (props.gl) {
      await import('echarts-gl')
    }

    // 全量 echarts 已在模块顶部静态引入（painter 注册时序确定），
    // 此处等待 v-chart 完成挂载与 init
    const instance = await waitForInstance()
    if (!instance) throw new Error('图表实例未初始化')

    if (props.scripts?.length) {
      const { loadScript } = await import('./loadScript')
      await Promise.all(props.scripts.map((s) => loadScript(s)))
    }

    // 静态 option 模式：无钩子时直接 setOption
    const staticOpt = normalizeOption()
    if (staticOpt && !props.onReady && !props.setup) {
      instance.setOption(staticOpt)
    }

    if (props.onReady) {
      const result = await props.onReady(buildContext())
      if (result) instance.setOption(result)
    }

    if (props.setup) {
      cleanupFn = (await props.setup(buildContext())) ?? null
    }
  } catch (e) {
    // 生产界面只展示消息；开发态保留完整堆栈，便于定位 GL/数据脚本的真实失败点
    if (import.meta.env.DEV) console.error('[EChartDemo] run failed', e)
    error.value = e instanceof Error ? e.message : '渲染失败'
    emit('error', error.value)
  } finally {
    loading.value = false
  }
}

onMounted(run)
onBeforeUnmount(() => {
  cleanupFn?.()
  cleanupFn = null
})
</script>

<template>
  <div class="echart-demo">
    <v-chart
      ref="chartRef"
      class="echart-demo__chart"
      :theme="theme"
      manual-update
      autoresize
    />
    <div v-if="loading" class="echart-demo__state">
      <AppIcon icon="ms:autorenew" :size="26" class="echart-demo__spinner" />
      <span>图表加载中…</span>
    </div>
    <div v-else-if="error" class="echart-demo__state echart-demo__state--error">
      <AppIcon icon="ms:error" :size="26" />
      <span class="echart-demo__error-msg">渲染失败：{{ error }}</span>
      <AppButton size="small" @click="run()">
        <AppIcon icon="ms:refresh" :size="14" />
        重试
      </AppButton>
    </div>
  </div>
</template>

<style scoped>
.echart-demo {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 360px;
}

.echart-demo__chart {
  width: 100%;
  height: 100%;
}

.echart-demo__state {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  font-size: 13px;
  color: rgb(var(--color-text-secondary-rgb));
  background: rgb(var(--color-background-rgb) / 0.6);
  backdrop-filter: blur(2px);
  -webkit-backdrop-filter: blur(2px);
}

.echart-demo__state--error {
  color: rgb(var(--color-error-rgb));
}

.echart-demo__spinner {
  animation: echart-demo-spin 1.2s linear infinite;
  opacity: 0.7;
}

.echart-demo__error-msg {
  max-width: 80%;
  text-align: center;
  word-break: break-all;
}

@keyframes echart-demo-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .echart-demo__spinner {
    animation: none;
  }
}
</style>
