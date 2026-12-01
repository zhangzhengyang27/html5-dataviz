<!--
  自适应容器组件 (Container Component)
  功能：创建一个自适应缩放的大屏容器，根据视口尺寸自动调整缩放比例，适用于数据可视化大屏
  特点：
    - 支持自定义宽高或自动获取容器尺寸
    - 自动根据视口尺寸进行缩放适配
    - 使用 transform scale 实现等比缩放，保持内容比例不变
    - 监听窗口大小和容器尺寸变化，自动更新缩放
    - 支持通过 options 属性传入自定义宽高
    - 支持 contain / cover / width / height 四种适配策略

  工作原理：
    1. 组件挂载时获取容器的实际尺寸或使用 options 中指定的尺寸
    2. 根据当前视口尺寸计算缩放比例（宽高分别计算）
    3. 使用 CSS transform scale 进行缩放
    4. 监听窗口大小和容器尺寸变化，自动更新缩放比例
-->
<template>
  <div
    ref="containerRef"
    class="fixed top-0 left-0 overflow-hidden origin-left-top z-[999] bg-[#050914]"
    :style="containerStyle"
    :data-fit="activeFit"
  >
    <template v-if="ready">
      <slot></slot>
    </template>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick, computed, watch, inject } from 'vue'
import { debounce } from '@/utils/debounce'
import { BIGSCREEN_FIT_KEY, type BigScreenFitMode } from './fit'

interface ContainerOptions {
  width?: number
  height?: number
  debounceDelay?: number
  /** 可选适配策略；不传时继承大屏详情页 provide 的全局策略 */
  fit?: BigScreenFitMode
}

const props = defineProps<{
  options?: ContainerOptions
}>()

// 详情页注入的适配策略；独立使用 DatavContainer 时没有 provider，回退到 contain。
const injectedFit = inject(BIGSCREEN_FIT_KEY, null)

const activeFit = computed<BigScreenFitMode>(
  () => props.options?.fit ?? injectedFit?.value ?? 'contain'
)

/** 模板引用：容器 DOM 元素 */
const containerRef = ref<HTMLElement | null>(null)

/** 容器宽度 */
const width = ref(0)
/** 容器高度 */
const height = ref(0)

/** 原始屏幕宽度 */
const originalWidth = ref(0)
/** 原始屏幕高度 */
const originalHeight = ref(0)

/** 是否准备就绪 */
const ready = ref(false)

/** ResizeObserver 实例：只监听真实尺寸变化，不监听 transform 写入 */
let observer: ResizeObserver | null = null

/** 防抖后的 resize 处理函数 */
let debouncedResize: (() => void) | null = null

/** 是否正在更新中，防止重复更新 */
let isUpdating = false

/** 当前待执行的缩放帧；适配模式切换时要取消旧帧，避免应用过期比例 */
let scaleFrame: number | null = null

/** 获取防抖延迟时间 */
const getDebounceDelay = (): number => props.options?.debounceDelay ?? 100

/** 验证尺寸是否有效（类型守卫：true 时 value 收窄为 number） */
const isValidSize = (value: number | null | undefined): value is number =>
  typeof value === 'number' && value > 0 && Number.isFinite(value)

/** 获取视口尺寸 */
const getViewportSize = () => ({
  width: document.documentElement.clientWidth || window.innerWidth,
  height: document.documentElement.clientHeight || window.innerHeight,
})

/** 获取容器尺寸 */
const getContainerSize = () => {
  const { width: optionWidth, height: optionHeight } = props.options ?? {}

  // 优先使用 options 中指定的尺寸
  if (isValidSize(optionWidth) && isValidSize(optionHeight)) {
    return { width: optionWidth, height: optionHeight }
  }

  // 如果没有指定，尝试从 DOM 元素获取
  if (containerRef.value) {
    const clientWidth = containerRef.value.clientWidth
    const clientHeight = containerRef.value.clientHeight
    if (isValidSize(clientWidth) && isValidSize(clientHeight)) {
      return { width: clientWidth, height: clientHeight }
    }
  }

  // 最后使用屏幕尺寸作为后备
  return {
    width: originalWidth.value || window.screen.width,
    height: originalHeight.value || window.screen.height,
  }
}

/** 容器样式 */
const containerStyle = computed(() => {
  const styles: Record<string, string> = {}
  const containerSize = getContainerSize()

  if (isValidSize(containerSize.width) && isValidSize(containerSize.height)) {
    styles.width = `${containerSize.width}px`
    styles.height = `${containerSize.height}px`
  }

  return styles
})

/** 初始化尺寸：获取容器的实际尺寸或使用 options 中指定的尺寸 */
const initSize = async () => {
  if (isUpdating) return

  await nextTick()

  if (!containerRef.value) return

  // 初始化原始屏幕尺寸（仅首次）
  if (!originalWidth.value || !originalHeight.value) {
    originalWidth.value = window.screen.width
    originalHeight.value = window.screen.height
  }

  // 获取容器尺寸
  const containerSize = getContainerSize()
  width.value = containerSize.width
  height.value = containerSize.height
}

/** 更新缩放比例：根据当前视口尺寸 + 适配策略计算并应用 */
const updateScale = () => {
  if (!containerRef.value || isUpdating) return

  const viewport = getViewportSize()
  const containerSize = getContainerSize()

  const realWidth = containerSize.width
  const realHeight = containerSize.height

  // 防止除零错误
  if (!isValidSize(realWidth) || !isValidSize(realHeight)) return
  if (!isValidSize(viewport.width) || !isValidSize(viewport.height)) return

  const widthScale = viewport.width / realWidth
  const heightScale = viewport.height / realHeight

  // 四种策略只在“取哪个比例”上不同，偏移量统一按缩放后的画布居中计算。
  const mode = activeFit.value
  const scale =
    mode === 'cover'
      ? Math.max(widthScale, heightScale)
      : mode === 'width'
        ? widthScale
        : mode === 'height'
          ? heightScale
          : Math.min(widthScale, heightScale)

  // 计算居中偏移量，使缩放后的容器在视口中居中
  const offsetX = (viewport.width - realWidth * scale) / 2
  const offsetY = (viewport.height - realHeight * scale) / 2

  // 切换 fit 时可能已有旧帧在排队；先取消，避免旧比例覆盖新比例。
  if (scaleFrame !== null) {
    cancelAnimationFrame(scaleFrame)
    scaleFrame = null
  }

  isUpdating = true
  scaleFrame = requestAnimationFrame(() => {
    if (containerRef.value) {
      containerRef.value.style.transform = `translate(${offsetX}px, ${offsetY}px) scale(${scale})`
      containerRef.value.style.transformOrigin = 'left top'
    }
    scaleFrame = null
    isUpdating = false
  })
}

/** 窗口大小变化处理函数 */
const onResize = async () => {
  await initSize()
  updateScale()
}

/**
 * 初始化 ResizeObserver：监听容器的真实布局尺寸。
 *
 * 这里刻意不再监听 style/class：updateScale() 会写 style.transform，
 * MutationObserver 会因此再次触发 resize，形成“写样式 → observer → 再缩放”的自触发链。
 * ResizeObserver 不会因 transform 变化而触发，尺寸契约更准确。
 */
const initResizeObserver = () => {
  if (!containerRef.value || typeof ResizeObserver === 'undefined') return

  observer = new ResizeObserver(() => {
    // 使用防抖避免布局抖动期间重复计算
    if (debouncedResize) {
      debouncedResize()
    }
  })

  observer.observe(containerRef.value)
}

/** 移除 ResizeObserver */
const removeResizeObserver = () => {
  if (observer) {
    observer.disconnect()
    observer = null
  }
}

/** 清理所有监听器 */
const cleanup = () => {
  // 移除窗口监听器
  if (debouncedResize) {
    window.removeEventListener('resize', debouncedResize)
    debouncedResize = null
  }

  // 移除 ResizeObserver
  removeResizeObserver()

  // 取消尚未执行的缩放帧
  if (scaleFrame !== null) {
    cancelAnimationFrame(scaleFrame)
    scaleFrame = null
  }
}

// 监听 options 变化，重新初始化
watch(
  () => props.options,
  async () => {
    if (ready.value) {
      await initSize()
      updateScale()
    }
  },
  { deep: true }
)

// 适配模式切换：等当前帧结束再算，避免 isUpdating 挡住新比例。
watch(activeFit, () => {
  if (!ready.value) return
  requestAnimationFrame(() => updateScale())
})

/** 组件挂载后初始化 */
onMounted(async () => {
  ready.value = false

  // 初始化尺寸
  await initSize()

  // 更新缩放比例
  updateScale()

  // 创建防抖函数
  debouncedResize = debounce(getDebounceDelay(), onResize)

  // 监听窗口大小变化
  window.addEventListener('resize', debouncedResize, { passive: true })

  // 初始化 ResizeObserver
  initResizeObserver()

  ready.value = true
})

/** 组件卸载前清理 */
onUnmounted(() => {
  cleanup()
})
</script>
