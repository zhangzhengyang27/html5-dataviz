import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  toValue,
  watch,
  type MaybeRefOrGetter,
  type Ref,
} from 'vue'

interface UseStepScrollOptions<T> {
  /** 可视区容器，用于测量高度 */
  container: Ref<HTMLElement | null>
  /** 内容容器，用于设置 transform */
  content: Ref<HTMLElement | null>
  data: MaybeRefOrGetter<readonly T[]>
  rowHeight: MaybeRefOrGetter<number>
  /** 每步间隔毫秒数 */
  speed: MaybeRefOrGetter<number>
  /** 行间距，用于计算步进距离与可视行数 */
  gap?: MaybeRefOrGetter<number>
}

/**
 * 步进式虚拟滚动。
 *
 * 只渲染可视行数 + 末尾补齐，按 speed 定时把内容上移一行，
 * transitionend 后把索引 +1 并瞬时归位，从而用少量 DOM 实现无限循环。
 */
export function useStepScroll<T>(options: UseStepScrollOptions<T>) {
  const containerHeight = ref(0)
  const activeIndex = ref(0)
  const isPaused = ref(false)
  const isTransitioning = ref(false)

  const rowPitch = computed(() => toValue(options.rowHeight) + toValue(options.gap ?? 0))
  const dataLength = computed(() => toValue(options.data).length)
  const isScroll = computed(
    () => containerHeight.value > 0 && dataLength.value * rowPitch.value > containerHeight.value
  )
  const visibleCount = computed(() => {
    if (!isScroll.value) return dataLength.value
    return Math.max(1, Math.ceil(containerHeight.value / rowPitch.value))
  })
  const loopData = computed(() => {
    const data = toValue(options.data)
    if (!isScroll.value) return data
    return data.concat(data.slice(0, visibleCount.value))
  })
  const displayList = computed(() =>
    loopData.value.slice(activeIndex.value, activeIndex.value + visibleCount.value)
  )

  const resetTransform = () => {
    const el = options.content.value
    if (!el) return
    el.style.transition = 'none'
    el.style.transform = 'translate3d(0, 0, 0)'
  }

  const step = () => {
    const el = options.content.value
    if (!el || !isScroll.value) return
    isTransitioning.value = true
    el.style.transition = 'transform 300ms ease-in'
    el.style.transform = `translate3d(0, ${-rowPitch.value}px, 0)`
  }

  const handleTransitionEnd = () => {
    if (!isScroll.value) return
    activeIndex.value = dataLength.value ? (activeIndex.value + 1) % dataLength.value : 0
    resetTransform()
    isTransitioning.value = false
  }

  let timer: ReturnType<typeof setInterval> | null = null
  const start = () => {
    if (timer) return
    timer = setInterval(() => {
      if (!isPaused.value && !isTransitioning.value && isScroll.value) step()
    }, toValue(options.speed))
  }
  const stop = () => {
    if (timer) {
      clearInterval(timer)
      timer = null
    }
  }

  const updateHeight = () => {
    containerHeight.value = options.container.value?.clientHeight ?? 0
  }

  let resizeObserver: ResizeObserver | null = null

  onMounted(() => {
    updateHeight()
    if (typeof ResizeObserver !== 'undefined' && options.container.value) {
      resizeObserver = new ResizeObserver(updateHeight)
      resizeObserver.observe(options.container.value)
    }
    if (isScroll.value) start()
  })

  onBeforeUnmount(() => {
    stop()
    resizeObserver?.disconnect()
    resizeObserver = null
  })

  watch(isScroll, (scroll) => {
    if (scroll) {
      start()
      return
    }
    stop()
    // 容器变高或数据变少时可能中断在过渡中，必须清掉过渡标记，否则再次可滚时不再步进
    isTransitioning.value = false
    activeIndex.value = 0
    resetTransform()
  })

  // 数据缩短且仍可滚时，activeIndex 可能越界导致列表为空，直接回到首行
  watch(dataLength, (len) => {
    if (activeIndex.value < len) return
    activeIndex.value = 0
    isTransitioning.value = false
    resetTransform()
  })

  return {
    containerHeight,
    activeIndex,
    isPaused,
    isTransitioning,
    isScroll,
    visibleCount,
    displayList,
    step,
    handleTransitionEnd,
    start,
    stop,
  }
}
