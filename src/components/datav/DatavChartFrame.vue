<!--
  图表容器契约（ChartFrame）
  解决三类问题：
  1. 容器尺寸为 0 时 echarts.init 会静默失败，留下 0×0 canvas；
  2. 图表在隐藏面板里初始化后，显示时不会知道父级尺寸已经变化；
  3. loading / empty / error 没有统一视觉，导致用户只看到空白。

  边界：
  - 只负责“什么时候挂载图表”和状态展示，不接管图表实例；
  - 尺寸变化时向 window 派发一次 resize，兼容现有监听 window resize 的图表；
  - 如果图表自己有 ResizeObserver，会收到两次 resize，但 ECharts 的 resize 是幂等的。
-->
<template>
  <div
    ref="frameRef"
    class="datav-chart-frame"
    :style="{ minHeight }"
    :data-chart-frame-state="frameState"
  >
    <div v-if="frameState === 'error'" class="datav-chart-frame__state" role="alert">
      <span class="datav-chart-frame__icon">!</span>
      <span>{{ error || errorText }}</span>
    </div>
    <div v-else-if="frameState === 'empty'" class="datav-chart-frame__state">
      <span class="datav-chart-frame__icon">·</span>
      <span>{{ emptyText }}</span>
    </div>
    <div v-else-if="frameState === 'loading'" class="datav-chart-frame__state" role="status">
      <span class="datav-chart-frame__spinner" aria-hidden="true" />
      <span>{{ loadingText }}</span>
    </div>
    <div v-else-if="frameState === 'sizing'" class="datav-chart-frame__state" aria-hidden="true">
      <span class="datav-chart-frame__skeleton" />
    </div>
    <div v-else class="datav-chart-frame__content">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'

const props = withDefaults(
  defineProps<{
    loading?: boolean
    empty?: boolean
    error?: string
    minHeight?: string
    loadingText?: string
    emptyText?: string
    errorText?: string
  }>(),
  {
    loading: false,
    empty: false,
    error: '',
    minHeight: '120px',
    loadingText: '图表加载中',
    emptyText: '暂无数据',
    errorText: '图表加载失败',
  }
)

const frameRef = ref<HTMLElement | null>(null)
const hasSize = ref(false)
let observer: ResizeObserver | null = null
let lastWidth = 0
let lastHeight = 0
let resizeFrame: number | null = null

/**
 * 只有拿到非零尺寸才挂载 slot。
 * 1px 也视为有效，避免某些 1px 分隔线场景被误判；真正的 0 高才拦截。
 */
const frameState = computed(() => {
  if (props.error) return 'error'
  if (props.empty) return 'empty'
  if (props.loading) return 'loading'
  if (!hasSize.value) return 'sizing'
  return 'ready'
})

const notifyChartResize = () => {
  if (resizeFrame !== null) cancelAnimationFrame(resizeFrame)
  resizeFrame = requestAnimationFrame(() => {
    // 现有图表普遍监听 window.resize；这里只做一次通知，不直接持有任何图表实例。
    window.dispatchEvent(new Event('resize'))
    resizeFrame = null
  })
}

const measure = () => {
  const el = frameRef.value
  if (!el) return
  const width = el.clientWidth
  const height = el.clientHeight
  const nextHasSize = width > 0 && height > 0

  // 尺寸从 0 变为有效时，下一帧再挂载，避免在布局未稳定时初始化图表。
  if (nextHasSize !== hasSize.value) {
    hasSize.value = nextHasSize
  }

  if (nextHasSize && (width !== lastWidth || height !== lastHeight)) {
    lastWidth = width
    lastHeight = height
    notifyChartResize()
  }
}

onMounted(() => {
  measure()
  if (typeof ResizeObserver === 'undefined' || !frameRef.value) return
  observer = new ResizeObserver(measure)
  observer.observe(frameRef.value)
})

onUnmounted(() => {
  observer?.disconnect()
  observer = null
  if (resizeFrame !== null) {
    cancelAnimationFrame(resizeFrame)
    resizeFrame = null
  }
})
</script>

<style scoped>
.datav-chart-frame {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.datav-chart-frame__content {
  width: 100%;
  height: 100%;
}

.datav-chart-frame__state {
  display: flex;
  width: 100%;
  height: 100%;
  min-height: inherit;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: rgba(219, 232, 255, 0.48);
  font-size: 12px;
  letter-spacing: 0.04em;
}

.datav-chart-frame__icon {
  display: inline-flex;
  width: 16px;
  height: 16px;
  align-items: center;
  justify-content: center;
  border: 1px solid currentColor;
  border-radius: 50%;
  font-size: 11px;
  line-height: 1;
}

.datav-chart-frame__spinner {
  width: 14px;
  height: 14px;
  border: 1px solid rgba(0, 212, 255, 0.25);
  border-top-color: #00d4ff;
  border-radius: 50%;
  animation: chart-frame-spin 0.8s linear infinite;
}

.datav-chart-frame__skeleton {
  width: 72%;
  height: 38%;
  border-radius: 6px;
  background: linear-gradient(
    90deg,
    rgba(37, 125, 255, 0.04) 0%,
    rgba(37, 125, 255, 0.12) 50%,
    rgba(37, 125, 255, 0.04) 100%
  );
  background-size: 200% 100%;
  animation: chart-frame-shimmer 1.4s ease-in-out infinite;
}

@keyframes chart-frame-spin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes chart-frame-shimmer {
  from {
    background-position: 200% 0;
  }
  to {
    background-position: -200% 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .datav-chart-frame__spinner,
  .datav-chart-frame__skeleton {
    animation: none;
  }
}
</style>
