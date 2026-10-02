<script setup lang="ts">
import { ref, watch, nextTick, onUnmounted } from 'vue'
import type { ChartExample } from '@/types/chart-examples'
import AppIcon from '@/components/common/AppIcon.vue'
import AppButton from '@/components/common/AppButton.vue'
import VueSfcRenderer from './VueSfcRenderer.vue'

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

async function renderEchartsOption() {
  const container = chartContainerRef.value
  if (!container) return
  const echarts = await import('echarts')
  const chart = echarts.init(container)
  chartInstance = chart

  let option: unknown
  if (props.example.optionCode) {
    option = new Function(`"use strict"; return (${props.example.optionCode})`)()
  }
  if (option) {
    chart.setOption(option as Record<string, unknown>, true)
  }

  if (props.example.initCode) {
    const initFn = new Function('chart', 'echarts', 'option', props.example.initCode)
    initFn(chart, echarts, option)
  }
}

async function renderAntvConfig() {
  const container = chartContainerRef.value
  if (!container) return
  const g2plot = await import('@antv/g2plot')
  let payload: { plotClass?: string; options?: Record<string, unknown> } = {}
  if (props.example.optionCode) {
    payload = new Function(`"use strict"; return (${props.example.optionCode})`)()
  }
  const PlotClass = (g2plot as Record<string, unknown>)[payload.plotClass || 'Line'] as
    | (new (el: HTMLElement, opts: Record<string, unknown>) => { render(): void; destroy(): void })
    | undefined
  if (PlotClass && payload.options) {
    antvPlotInstance = new PlotClass(container, payload.options)
    ;(antvPlotInstance as { render(): void }).render()
  }
}

/* ─── Main render dispatcher ─── */

async function renderExample() {
  loading.value = true
  error.value = null

  try {
    const kind = props.example.loaderKind
    const hasOption = !!props.example.optionCode
    const hasComponent = !!props.example.componentCode

    if (hasComponent) {
      // Vue SFC rendering is delegated to VueSfcRenderer
      return
    }

    if (hasOption) {
      cleanupChart()
      switch (kind) {
        case 'echarts-option':
        case 'echarts-api-async':
          await renderEchartsOption()
          break
        case 'antv-config':
          await renderAntvConfig()
          break
        default:
          throw new Error(`未知的 loaderKind: ${kind}`)
      }
    } else {
      throw new Error('该示例暂无渲染代码')
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    const stack = e instanceof Error ? e.stack : ''
    console.error('[ChartExampleRenderer] render error:', msg, stack)
    error.value = msg + (stack ? '\n' + stack : '')
  } finally {
    loading.value = false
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
      <div v-if="loading" class="renderer-state">正在加载图表...</div>
      <div v-else-if="error" class="renderer-state renderer-state--error">{{ error }}</div>
      <VueSfcRenderer
        v-else-if="example.componentCode"
        ref="sfcRendererRef"
        :source="{ raw: example.componentCode }"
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
      <template v-else>
        <div ref="chartContainerRef" class="chart-container" />
      </template>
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
  transition: all 0.15s ease;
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
