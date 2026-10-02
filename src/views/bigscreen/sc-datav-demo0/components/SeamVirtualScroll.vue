<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue'

export interface ScrollColumn {
  title?: string
  dataIndex?: string
  align?: 'left' | 'right' | 'center'
  flex?: number
}

interface Props {
  rowHeight?: number
  speed?: number
  column?: ScrollColumn[]
  data?: Record<string, string | number>[]
}

const props = withDefaults(defineProps<Props>(), {
  rowHeight: 48,
  speed: 3000,
  column: () => [],
  data: () => [],
})

const wrapperRef = ref<HTMLDivElement | null>(null)
const contentRef = ref<HTMLDivElement | null>(null)
const containerHeight = ref(0)
const activeIndex = ref(0)
const isPaused = ref(false)
const isTransitioning = ref(false)

const gap = 4
const totalRowHeight = computed(() => props.rowHeight + gap)

const isScroll = computed(() => {
  if (containerHeight.value <= 0) return false
  return props.data.length * totalRowHeight.value > containerHeight.value
})

const visibleCount = computed(() => {
  if (!isScroll.value) return props.data.length
  return Math.ceil(containerHeight.value / totalRowHeight.value)
})

const loopData = computed(() => {
  if (!isScroll.value) return props.data
  return props.data.concat(props.data.slice(0, visibleCount.value))
})

const displayList = computed(() => {
  return loopData.value.slice(activeIndex.value, activeIndex.value + visibleCount.value)
})

let timer: ReturnType<typeof setInterval> | null = null

const resetTransform = () => {
  if (!contentRef.value) return
  contentRef.value.style.transition = 'none'
  contentRef.value.style.transform = 'translate3d(0, 0, 0)'
}

const step = () => {
  if (!contentRef.value || !isScroll.value) return
  isTransitioning.value = true
  contentRef.value.style.transition = 'transform 300ms ease-in'
  contentRef.value.style.transform = `translate3d(0, ${-totalRowHeight.value}px, 0)`
}

const onTransitionEnd = () => {
  if (!isScroll.value) return
  activeIndex.value = (activeIndex.value + 1) % props.data.length
  resetTransform()
  isTransitioning.value = false
}

const start = () => {
  if (timer) return
  timer = setInterval(() => {
    if (isPaused.value || isTransitioning.value || !isScroll.value) return
    step()
  }, props.speed)
}

const stop = () => {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

const updateHeight = () => {
  containerHeight.value = wrapperRef.value?.clientHeight ?? 0
}

watch(isScroll, (scroll) => {
  if (scroll) {
    activeIndex.value = 0
    resetTransform()
    start()
  } else {
    stop()
    activeIndex.value = 0
    resetTransform()
  }
})

let resizeObserver: ResizeObserver | null = null

onMounted(() => {
  updateHeight()
  resizeObserver = new ResizeObserver(updateHeight)
  if (wrapperRef.value) resizeObserver.observe(wrapperRef.value)
  if (isScroll.value) start()
})

onUnmounted(() => {
  stop()
  resizeObserver?.disconnect()
})

const handleMouseEnter = () => {
  isPaused.value = true
}

const handleMouseLeave = () => {
  isPaused.value = false
}
</script>

<template>
  <div class="seam-scroll" @mouseenter="handleMouseEnter" @mouseleave="handleMouseLeave">
    <div class="seam-scroll__header">
      <div
        v-for="(col, idx) in column"
        :key="idx"
        class="seam-scroll__cell"
        :style="{ flex: col.flex ?? 1, textAlign: col.align ?? 'left' }"
      >
        {{ col.title }}
      </div>
    </div>
    <div ref="wrapperRef" class="seam-scroll__body">
      <div ref="contentRef" class="seam-scroll__content" @transitionend="onTransitionEnd">
        <div
          v-for="(item, idx) in displayList"
          :key="`${activeIndex}-${idx}`"
          class="seam-scroll__row"
          :style="{ height: `${rowHeight}px` }"
        >
          <div
            v-for="(col, cidx) in column"
            :key="cidx"
            class="seam-scroll__cell"
            :style="{ flex: col.flex ?? 1, textAlign: col.align ?? 'left' }"
          >
            {{ col.dataIndex ? item[col.dataIndex] : '' }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.seam-scroll {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  -webkit-mask-image: linear-gradient(to bottom, black 80%, transparent 100%);
  mask-image: linear-gradient(to bottom, black 80%, transparent 100%);
}

.seam-scroll__header {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0 0.75rem;
  height: 48px;
  font-size: 1rem;
  line-height: 1.5rem;
  color: #ffffff;
}

.seam-scroll__body {
  flex: 1 1 0;
  position: relative;
  overflow: hidden;
}

.seam-scroll__content {
  color: #ffffff;
}

.seam-scroll__row {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0 0.75rem;
  margin: 2px 0;
  font-size: 0.9375rem;
  line-height: 1.5rem;
  border-width: 1px 0;
  border-style: solid;
  border-color: rgba(255, 255, 255, 0.1);
}

.seam-scroll__row:nth-child(even) {
  border-color: transparent;
}

.seam-scroll__cell {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
