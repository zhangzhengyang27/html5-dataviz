<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount, nextTick, type Ref } from 'vue'
import VChart from 'vue-echarts'
import * as echarts from 'echarts'
import { toast } from '@/composables/useToast'
import type VChartType from 'vue-echarts'

export interface ChartContext {
  echarts: typeof import('echarts')
  /** 底层 ECharts 实例的代理，支持 myChart.setOption / getOption / on / resize 等 */
  myChart: Record<string, unknown>
  setOption: (opt: Record<string, unknown>, opts?: unknown) => void
  registerTransform: (transform: unknown) => void
  registerMap: (name: string, geoJson: unknown) => Promise<void>
  loadScript: (src: string) => Promise<void>
  fetchJson: (path: string) => Promise<unknown>
}

/** 示例业务逻辑入口：接收统一上下文，内部自行调用 setOption / 绑定事件；可返回清理函数（如清除定时器） */
export type ChartSetup = (ctx: ChartContext) => void | Promise<void | (() => void)>

const props = defineProps<{
  /** 静态 option 对象 */
  option?: Record<string, unknown> | Ref<Record<string, unknown>>
  /** 异步初始化钩子：返回最终 option */
  onReady?: (
    ctx: ChartContext
  ) => Promise<Record<string, unknown> | void> | Record<string, unknown> | void
  /** 示例业务逻辑钩子：在实例就绪后调用，统一承接 onMounted 内的差异代码 */
  setup?: ChartSetup
  /** 官方示例 optionCode（赋值式 option = {...}），在实例就绪后执行并 setOption */
  optionCode?: string
  /** 直接执行 echarts 官方示例脚本（含 setOption 调用），注入 ctx 全局 */
  code?: string
  /** 执行 code 前需要预加载的外部脚本（/echarts-data/lib/...） */
  scripts?: string[]
  /** 是否需要 echarts-gl，自动预加载 GL 扩展 */
  gl?: boolean
}>()

const emit = defineEmits<{ error: [message: string] }>()

// 复用 <v-chart>（vue-echarts），autoresize 自带尺寸自适应。
// 此前依赖"全局注册"，但全站从未注册过该组件，导致图表实例永远初始化不出来；
// 现改为本组件局部引入。echarts 全量包在模块求值期完成全部图表/painter 注册，
// 确保 <v-chart> 挂载 init 时 CanvasRenderer 必然就绪（否则 zrender 报
// "Renderer 'undefined' is not imported"，此前靠 chunk 求值顺序侥幸通过）。
type VChartInstance = InstanceType<typeof VChartType>
const chartRef = ref<VChartInstance | null>(null)
const loading = ref(true)
const error = ref<string | null>(null)
// setup 返回的清理函数（如清除 setInterval/setTimeout），组件卸载时统一调用
let cleanupFn: (() => void) | null = null

function normalizeOption(): Record<string, unknown> | null {
  const o = props.option
  if (!o) return null
  if (typeof o === 'object' && 'value' in o) {
    const maybeRef = o as Ref<Record<string, unknown>>
    if (maybeRef.value !== undefined) return maybeRef.value
    return o as Record<string, unknown>
  }
  return o as Record<string, unknown>
}

async function getEcharts() {
  // 全量 echarts 已在模块顶部静态引入（副作用完成注册），此处仅统一取用入口
  return echarts as unknown as typeof import('echarts')
}

type AnyFn = (...args: unknown[]) => unknown

/** 解析 vue-echarts 暴露的底层实例（chartRef.value.chart 即为 ECharts 实例） */
function resolveInstance(): VChartInstance['chart'] | null {
  const c = chartRef.value
  if (!c) return null
  return c.chart ?? null
}

/** 延迟解析代理：保持与原 332 个示例的 chartInstance 访问语义一致 */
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
          // 与 buildContext.setOption 语义统一（走 vue-echarts 实例、默认 merge，不强制 notMerge）
          return (opt: unknown, opts?: unknown) => {
            const c = chartRef.value
            if (c && typeof c.setOption === 'function') c.setOption(opt as never, opts as never)
          }
        }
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

async function buildContext(): Promise<ChartContext> {
  const echarts = await getEcharts()
  const { loadScript } = await import('./loadScript')
  return {
    echarts,
    myChart: buildMyChartProxy(),
    setOption: (opt: Record<string, unknown>, opts?: unknown) => {
      const c = chartRef.value
      if (c && typeof c.setOption === 'function') c.setOption(opt, opts as never)
    },
    registerTransform: (t: unknown) => echarts.registerTransform(t as never),
    registerMap: async (name: string, geoJson: unknown) =>
      echarts.registerMap(name, geoJson as never),
    loadScript: (src: string) => loadScript(src),
    fetchJson: async (path: string) => {
      const ROOT_PATH = '/echarts-data'
      const r = await fetch(ROOT_PATH + path)
      if (!r.ok) throw new Error(`加载资源失败: ${path} (${r.status})`)
      return r.json()
    },
  }
}

async function run() {
  loading.value = true
  error.value = null
  try {
    // 先确保全量 echarts（全部图表类型）注册进 core，再执行任何 setOption
    await getEcharts()
    await nextTick()
    const instance = resolveInstance()
    if (!instance) throw new Error('图表实例未初始化')

    const { loadScript } = await import('./loadScript')
    // echarts-gl 由 ES Module 入口自带 side-effect 注入（import echarts from 'echarts' + registerPreprocessor），
    // 不应走 loadScript 注入 UMD 版（/echarts-data/lib/echarts-gl.min.js 是 v6 AMD/UMD 包，
    // 会因 loadScript 临时屏蔽 window.define 而执行失败）。这里仅保证模块加载即可。
    if (props.gl) {
      await import('echarts-gl')
    }
    if (props.scripts?.length) {
      await Promise.all(props.scripts.map((s) => loadScript(s)))
    }

    const staticOpt = normalizeOption()
    if (staticOpt && !props.onReady && !props.code && !props.optionCode && !props.setup) {
      instance.setOption(staticOpt)
    }

    if (props.optionCode) {
      const ctx = await buildContext()
      const factory = new Function(
        'ctx',
        'echarts',
        'myChart',
        'loadScript',
        'setOption',
        'fetchJson',
        'registerTransform',
        'registerMap',
        'window',
        'document',
        'setInterval',
        'setTimeout',
        'console',
        'Promise',
        'var option;\n' +
          props.optionCode +
          '\n;return (typeof option !== "undefined") ? option : undefined;'
      ) as (...args: unknown[]) => Record<string, unknown> | undefined
      const result = factory(
        ctx,
        ctx.echarts,
        ctx.myChart,
        ctx.loadScript,
        ctx.setOption,
        ctx.fetchJson,
        ctx.registerTransform,
        ctx.registerMap,
        window,
        document,
        setInterval,
        setTimeout,
        console,
        Promise
      )
      if (result) instance.setOption(result)
    } else if (props.code) {
      const ctx = await buildContext()
      const factory = new Function(
        'ctx',
        'echarts',
        'myChart',
        'loadScript',
        'setOption',
        'fetchJson',
        'registerTransform',
        'registerMap',
        'window',
        'document',
        'setInterval',
        'setTimeout',
        'console',
        'Promise',
        'var option;\n' + props.code
      ) as (...args: unknown[]) => void
      factory(
        ctx,
        ctx.echarts,
        ctx.myChart,
        ctx.loadScript,
        ctx.setOption,
        ctx.fetchJson,
        ctx.registerTransform,
        ctx.registerMap,
        window,
        document,
        setInterval,
        setTimeout,
        console,
        Promise
      )
    } else if (props.onReady) {
      const ctx = await buildContext()
      const result = await props.onReady(ctx)
      if (result) instance.setOption(result)
    }

    // setup 钩子：统一承接示例的差异化业务逻辑（构建 option / 绑定事件 / 定时更新等）
    if (props.setup) {
      const ctx = await buildContext()
      cleanupFn = (await props.setup(ctx)) ?? null
    }
  } catch (e) {
    error.value = e instanceof Error ? e.message : '渲染失败'
    emit('error', error.value)
    toast.error(error.value)
  } finally {
    loading.value = false
  }
}

onMounted(run)
onBeforeUnmount(() => {
  // 清理 setup 内创建的定时器 / 事件等；图表实例交由 vue-echarts 卸载时自动 dispose
  cleanupFn?.()
})
</script>

<template>
  <div class="relative h-full w-full min-h-90">
    <v-chart
      ref="chartRef"
      class="h-full w-full"
      :option="{ xAxis: {}, yAxis: {}, series: [] }"
      manual-update
      autoresize
    />
    <div
      v-if="loading"
      class="absolute inset-0 flex items-center justify-center text-[13px] text-slate-500"
    >
      加载中…
    </div>
    <div
      v-else-if="error"
      class="absolute inset-0 flex items-center justify-center text-[13px] text-red-500"
    >
      渲染失败：{{ error }}
    </div>
  </div>
</template>
