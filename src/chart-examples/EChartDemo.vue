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
 * 只能收紧不能变更；曾有的 optionCode/code/gl 字符串执行路径已随迁移退役（零消费方）。
 */
import { ref, onMounted, onBeforeUnmount, nextTick, type Ref } from 'vue'
import VChart from 'vue-echarts'
import * as echarts from 'echarts'
import AppIcon from '@/components/common/AppIcon.vue'
import AppButton from '@/components/common/AppButton.vue'
import { theme } from '@/composables/useTheme'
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
}>()

const emit = defineEmits<{ error: [message: string] }>()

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

function buildContext(): ChartContext {
  return {
    echarts,
    myChart: buildMyChartProxy(),
    setOption: (opt, opts?) => {
      const c = chartRef.value
      if (c && typeof c.setOption === 'function') c.setOption(opt, opts as never)
    },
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
