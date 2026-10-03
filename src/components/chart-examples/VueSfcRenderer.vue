<script setup lang="ts">
import {
  ref,
  watch,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  computed,
  nextTick,
  onErrorCaptured,
} from 'vue'
import type { Component } from 'vue'
import { compileSfcToComponent } from '@/utils/sfcRuntime'
import { registerSfcComponent } from '@/utils/sfc-modules'

// 沙箱示例同样依赖 <v-chart>（迁移约定见 docs/CODE_TO_VCHART_GUIDE.md）。
// 全局注册会让主包背 上 echarts，这里在首次编译前懒注册，echarts 仅随详情页加载链出现。
// 注意：<script setup> 顶层 let 编译进 setup()，此缓存是"每实例"而非模块级——
// 失败必须清缓存（与 datasetCache/highlighter 的失败重试口径一致），
// 否则同一实例 refresh 会永远命中被缓存的 rejected promise。
let sandboxVChartReady: Promise<void> | null = null
function ensureSandboxVChart(): Promise<void> {
  if (!sandboxVChartReady) {
    const attempt = (async () => {
      const [{ default: VChart }, fullEcharts] = await Promise.all([
        import('vue-echarts'),
        import('echarts'),
      ])
      registerSfcComponent('v-chart', VChart as unknown as Component)
      registerSfcComponent('VChart', VChart as unknown as Component)
      void fullEcharts
    })()
    const guarded = attempt.catch((err) => {
      if (sandboxVChartReady === guarded) sandboxVChartReady = null
      throw err
    })
    sandboxVChartReady = guarded
  }
  return sandboxVChartReady
}

interface SfcSource {
  raw: string
  componentPath?: string
}

type RendererMode = 'card' | 'detail'

const props = defineProps<{
  source: SfcSource
  demoId: string
  lazy?: boolean
  mode?: RendererMode
  inferredComponentPath?: string
}>()

const emit = defineEmits<{
  error: [message: string]
}>()

const containerRef = ref<HTMLElement | null>(null)
const compiledComponent = shallowRef<Component | null>(null)
const loading = ref(false)
const error = ref<string | null>(null)
const styleCleanup = ref<(() => void) | null>(null)
const rendered = ref(false)
const isActivated = ref(false)

let observer: IntersectionObserver | null = null
let rafCheckId: number | null = null

const hasSource = computed(() => Boolean(props.source?.raw))

const effectiveComponentPath = computed<string | undefined>(() => {
  return props.source.componentPath || props.inferredComponentPath
})

// 等待容器获得非零高度再编译，避免在父级尚未完成布局时子组件 onMounted 读到 0
const MAX_LAYOUT_WAIT_FRAMES = 60

// 编译代次：每次 compile() 自增。源码/示例切换会触发新一轮 compile，
// 在飞的旧编译在各 await 续体处比对代次，过期则自弃（不回填组件、不报错、不动 loading），
// 保证"最后请求胜出"——否则编译进行中切换示例会渲染出上一个示例的图表。
let compileSeq = 0

function compileWhenReady() {
  if (!containerRef.value) {
    void compile()
    return
  }

  let frames = 0
  const tryCompile = () => {
    if (!containerRef.value) return
    const height = containerRef.value.getBoundingClientRect().height
    if (height > 0 || frames >= MAX_LAYOUT_WAIT_FRAMES) {
      stopViewportCheck()
      void compile()
      return
    }
    frames++
    rafCheckId = requestAnimationFrame(tryCompile)
  }

  stopViewportCheck()
  rafCheckId = requestAnimationFrame(tryCompile)
}

function injectStylesWithCleanup(styles: string[], scopeId: string): () => void {
  // 使用唯一 id，避免与上一次编译的样式冲突，确保每次刷新都会重新注入
  const ids: string[] = []
  const timestamp = Date.now()
  styles.forEach((style, index) => {
    const id = `style-${scopeId}-${timestamp}-${index}`
    const styleEl = document.createElement('style')
    styleEl.id = id
    styleEl.textContent = style
    document.head.appendChild(styleEl)
    ids.push(id)
  })
  return () => {
    ids.forEach((id) => {
      const el = document.getElementById(id)
      if (el) el.remove()
    })
  }
}

async function compile() {
  if (!hasSource.value) return
  const gen = ++compileSeq
  rendered.value = true
  loading.value = true
  error.value = null

  try {
    await ensureSandboxVChart()
    if (gen !== compileSeq) return
    const { component, styles } = await compileSfcToComponent(
      { raw: props.source.raw },
      {
        demoId: props.demoId,
        componentPath: effectiveComponentPath.value,
      }
    )
    if (gen !== compileSeq) return
    if (!component) throw new Error('编译结果为空')

    const id = `sfc-${props.demoId}`
    const newCleanup = injectStylesWithCleanup(styles, id)
    // 强制浏览器在挂载新组件前完成当前容器及父级布局重算，避免子组件 onMounted 读到 0 高度
    void containerRef.value?.getBoundingClientRect()
    compiledComponent.value = component

    await nextTick()
    if (gen !== compileSeq) {
      // 已过期：撤掉本代注入的样式，组件由最新代次覆盖
      newCleanup()
      return
    }
    cleanupStyles()
    styleCleanup.value = newCleanup
  } catch (e) {
    if (gen !== compileSeq) return
    error.value = e instanceof Error ? e.message : '渲染失败'
    emit('error', error.value)
  } finally {
    if (gen === compileSeq) {
      loading.value = false
    }
  }
}

function cleanupStyles() {
  if (styleCleanup.value) {
    styleCleanup.value()
    styleCleanup.value = null
  }
}

function reset() {
  cleanupStyles()
  disconnectObserver()
  compiledComponent.value = null
  rendered.value = false
  error.value = null
  isActivated.value = false
}

function activate() {
  if (isActivated.value) return
  isActivated.value = true
  disconnectObserver()
  compileWhenReady()
}

function handleMouseEnter() {
  if (props.lazy) {
    activate()
  }
}

function createObserver() {
  if (!props.lazy || !containerRef.value || typeof IntersectionObserver === 'undefined') return
  observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          activate()
        }
      })
    },
    { threshold: 0, rootMargin: '600px' }
  )
  observer.observe(containerRef.value)
}

function disconnectObserver() {
  if (observer) {
    observer.disconnect()
    observer = null
  }
}

// 仅用于取消 compileWhenReady 中等待容器高度的 rAF（非视口轮询）。
function stopViewportCheck() {
  if (rafCheckId !== null) {
    cancelAnimationFrame(rafCheckId)
    rafCheckId = null
  }
}

watch(
  () => [props.demoId, props.source.raw],
  () => {
    reset()
    if (!props.lazy) {
      compileWhenReady()
    } else if (containerRef.value) {
      createObserver()
    }
  },
  { immediate: true }
)

onMounted(() => {
  if (props.lazy) {
    // 优先用 IntersectionObserver（高效）；不支持时直接激活以保底。
    if (typeof IntersectionObserver === 'undefined') {
      activate()
    } else {
      createObserver()
    }
  }
})

onBeforeUnmount(() => {
  cleanupStyles()
  disconnectObserver()
})

// 卡片级错误隔离：坏课的 setup / 渲染 / 生命周期钩子错误（如缺 import、钩子引用未定义变量、
// 引用已丢失的共享组件 → Invalid vnode type: undefined）在此就地捕获并显示兜底，
// return false 阻止冒泡到应用级 ErrorBoundary，避免一个坏卡片拖垮整页（含同页其他好卡片）。
onErrorCaptured((err: unknown, _inst: unknown) => {
  const msg = err instanceof Error ? err.message : String(err)
  if (!error.value) {
    error.value = msg
    emit('error', msg)
    // 清空已编译组件，使模板切换到 fallback 兜底显示
    compiledComponent.value = null
  }
  return false
})

function refresh() {
  compileWhenReady()
}

defineExpose({
  refresh,
})
</script>

<template>
  <div
    ref="containerRef"
    class="vue-sfc-renderer"
    :class="{ 'vue-sfc-renderer--card': props.mode === 'card', 'is-activated': isActivated }"
    @mouseenter="handleMouseEnter"
  >
    <div
      v-if="!props.source.componentPath && !effectiveComponentPath && props.mode !== 'card'"
      class="missing-component-path-badge"
      title="缺少 componentPath，可能导致依赖模块无法解析"
    >
      缺失 componentPath
    </div>
    <component :is="compiledComponent" v-if="compiledComponent" />
    <slot v-else-if="error" name="fallback" :error="error">组件渲染失败</slot>
    <slot v-else-if="loading" name="loading" />
    <slot v-else name="placeholder" />
  </div>
</template>

<style scoped>
.vue-sfc-renderer {
  width: 100%;
  height: 100%;
  min-height: 0;
  position: relative;
  overflow: hidden;
}
</style>

<style>
.vue-sfc-renderer--card > * {
  width: 100% !important;
  height: 100% !important;
}

.vue-sfc-renderer--card .demo-container,
.vue-sfc-renderer--card .chart,
.vue-sfc-renderer--card .echarts {
  width: 100% !important;
  height: 100% !important;
}

.vue-sfc-renderer--card canvas,
.vue-sfc-renderer--card svg {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.missing-component-path-badge {
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 10;
  padding: 4px 8px;
  border-radius: var(--radius-sm);
  background: rgb(var(--color-error-rgb) / 0.9);
  color: rgb(var(--color-text-rgb));
  font-size: 11px;
  font-weight: 600;
  line-height: 1;
  pointer-events: none;
}
</style>
