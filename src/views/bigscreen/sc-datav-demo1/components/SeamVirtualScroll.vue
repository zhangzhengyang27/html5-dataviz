<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'

interface Column {
  title?: string
  dataIndex?: string
  align?: 'center' | 'left' | 'right'
  flex?: number
  noScroll?: boolean
  render?: (index: number) => unknown
}

interface Props {
  rowHeight?: number
  column?: Column[]
  data?: Record<string, unknown>[]
  speed?: number
  styles?: {
    header?: Record<string, string>
    body?: Record<string, string>
  }
}

const props = withDefaults(defineProps<Props>(), {
  rowHeight: 48,
  column: () => [],
  data: () => [],
  speed: 3000,
})

const warperRef = ref<HTMLDivElement | null>(null)
const contentRef = ref<HTMLDivElement | null>(null)
const warperHeight = ref(0)
const activeIndex = ref(0)
const isScroll = ref(true)
const rafId = ref<number | null>(null)
const lastTime = ref(0)

const rowH = computed(() => props.rowHeight + 2)
const isScrollHeight = computed(() => {
  return props.data.length * rowH.value > warperHeight.value && warperHeight.value > 0
})
const len = computed(() => Math.ceil(warperHeight.value / rowH.value))

const list = computed(() => {
  if (!isScrollHeight.value) return props.data
  return props.data.concat(props.data.slice(0, len.value))
})

const renderList = computed(() => {
  contentRef.value?.style.setProperty('transform', 'translate3d(0, 0, 0)')
  contentRef.value?.style.setProperty('transition', 'none')
  return list.value.slice(activeIndex.value, activeIndex.value + len.value)
})

const onTransitionEnd = () => {
  activeIndex.value = (activeIndex.value + 1) % props.data.length
}

const tick = (timestamp: number) => {
  if (isScroll.value && isScrollHeight.value) {
    if (timestamp - lastTime.value >= props.speed) {
      contentRef.value?.style.setProperty('transform', `translate3d(0, ${-rowH.value}px, 0)`)
      contentRef.value?.style.setProperty('transition', 'transform 300ms ease-in 0s')
      lastTime.value = timestamp
    }
  }
  rafId.value = requestAnimationFrame(tick)
}

let _resizeObserver: ResizeObserver | null = null

onMounted(() => {
  if (warperRef.value) {
    warperHeight.value = warperRef.value.clientHeight
    _resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        warperHeight.value = entry.contentRect.height
      }
    })
    _resizeObserver.observe(warperRef.value)
  }
  rafId.value = requestAnimationFrame(tick)
})

onUnmounted(() => {
  if (rafId.value) cancelAnimationFrame(rafId.value)
  if (_resizeObserver) _resizeObserver.disconnect()
})
</script>

<template>
  <div class="sc-seam-scroll" @mouseenter="isScroll = false" @mouseleave="isScroll = true">
    <div class="sc-seam-scroll__header" :style="styles?.header">
      <div
        v-for="(col, idx) in column"
        :key="idx"
        class="sc-seam-scroll__header-item"
        :style="{ textAlign: col.align ?? 'left', flex: col.flex ?? 1 }"
      >
        {{ col.title }}
      </div>
    </div>
    <div ref="warperRef" class="sc-seam-scroll__table">
      <div
        v-if="renderList.length > 0"
        ref="contentRef"
        class="sc-seam-scroll__content"
        :style="styles?.body"
        @transitionend="onTransitionEnd"
      >
        <div
          v-for="(item, idx) in renderList"
          :key="idx + activeIndex"
          class="sc-seam-scroll__row"
          :style="{ height: `${rowHeight}px` }"
        >
          <div
            v-for="(col, cidx) in column"
            :key="cidx"
            class="sc-seam-scroll__row-item"
            :style="{ textAlign: col.align ?? 'left', flex: col.flex ?? 1 }"
          >
            <template v-if="col.noScroll">
              <component
                :is="() => col.render?.((idx + activeIndex) % len) ?? item[col.dataIndex ?? '']"
              />
            </template>
            <span v-else class="sc-seam-scroll__scroll-item">
              <component
                :is="() => col.render?.((idx + activeIndex) % len) ?? item[col.dataIndex ?? '']"
              />
            </span>
          </div>
        </div>
      </div>
      <div v-else class="sc-seam-scroll__empty">暂无数据</div>
    </div>
  </div>
</template>

<style scoped>
.sc-seam-scroll {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  transform: translate3d(0, 0, 0);
  mask-image: linear-gradient(to bottom, black 80%, transparent 100%);
  -webkit-mask-image: linear-gradient(to bottom, black 80%, transparent 100%);
}

.sc-seam-scroll__header {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  padding-inline: 0.5rem;
  font-size: 0.875rem;
  line-height: 1.25rem;
  height: 40px;
  color: rgba(0, 0, 0, 0.6);
}

.sc-seam-scroll__header-item {
  flex: 1;
}

.sc-seam-scroll__table {
  flex: 1 1 0;
  position: relative;
  height: 100%;
  overflow: hidden;
}

.sc-seam-scroll__content {
  color: #000000;
}

.sc-seam-scroll__row {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  font-size: 0.875rem;
  line-height: 1.25rem;
  padding-inline: 0.5rem;
  margin: 2px;
  border-width: 1px 0;
  border-style: solid;
}

.sc-seam-scroll__row:nth-child(odd) {
  border-color: rgba(0, 0, 0, 0.1);
}

.sc-seam-scroll__row:nth-child(even) {
  border-color: transparent;
}

.sc-seam-scroll__row-item {
  flex: 1;
  min-height: 0;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sc-seam-scroll__scroll-item {
  display: flex;
  width: max-content;
  animation: sc-marquee 3s linear infinite both alternate;
}

@keyframes sc-marquee {
  from {
    transform: translateX(0px);
  }
  to {
    transform: translateX(min(100cqw - 100%, 0px));
  }
}

.sc-seam-scroll__empty {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(0, 0, 0, 0.5);
}
</style>
