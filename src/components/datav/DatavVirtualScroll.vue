<template>
  <div
    class="datav-virtual-scroll"
    :class="`is-${theme}`"
    @mouseenter="isPaused = true"
    @mouseleave="isPaused = false"
  >
    <div class="datav-virtual-scroll__header" :style="styles?.header">
      <div
        v-for="(col, idx) in column"
        :key="idx"
        class="datav-virtual-scroll__cell"
        :style="{ textAlign: col.align ?? 'left', flex: col.flex ?? 1 }"
      >
        {{ col.title }}
      </div>
    </div>
    <div ref="wrapperRef" class="datav-virtual-scroll__body">
      <div
        v-if="displayList.length > 0"
        ref="contentRef"
        class="datav-virtual-scroll__content"
        :style="styles?.body"
        @transitionend="handleTransitionEnd"
      >
        <div
          v-for="(item, idx) in displayList"
          :key="`${activeIndex}-${idx}`"
          class="datav-virtual-scroll__row"
          :style="{ height: `${rowHeight}px` }"
        >
          <div
            v-for="(col, cidx) in column"
            :key="cidx"
            class="datav-virtual-scroll__cell"
            :style="{ textAlign: col.align ?? 'left', flex: col.flex ?? 1 }"
          >
            <template v-if="col.render">
              <component :is="() => col.render?.((idx + activeIndex) % Math.max(data.length, 1))" />
            </template>
            <template v-else>{{ item[col.dataIndex ?? ''] }}</template>
          </div>
        </div>
      </div>
      <div v-else class="datav-virtual-scroll__empty">暂无数据</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useStepScroll } from '@/composables/useStepScroll'

export interface ScrollColumn {
  title?: string
  dataIndex?: string
  align?: 'left' | 'right' | 'center'
  flex?: number
  /** 关闭单行超宽跑马灯（默认关闭，保留字段兼容旧数据） */
  noScroll?: boolean
  /** 自定义单元格渲染，参数为数据索引 */
  render?: (index: number) => unknown
}

interface Props {
  rowHeight?: number
  speed?: number
  /** 行间距，用于步进距离计算 */
  gap?: number
  column?: ScrollColumn[]
  data?: Record<string, unknown>[]
  theme?: 'dark' | 'light'
  styles?: {
    header?: Record<string, string>
    body?: Record<string, string>
  }
}

const props = withDefaults(defineProps<Props>(), {
  rowHeight: 48,
  speed: 3000,
  gap: 4,
  column: () => [],
  data: () => [],
  theme: 'dark',
  styles: undefined,
})

const wrapperRef = ref<HTMLDivElement | null>(null)
const contentRef = ref<HTMLDivElement | null>(null)

const { activeIndex, isPaused, displayList, handleTransitionEnd } = useStepScroll({
  container: wrapperRef,
  content: contentRef,
  data: () => props.data,
  rowHeight: () => props.rowHeight,
  speed: () => props.speed,
  gap: () => props.gap,
})
</script>

<style scoped>
.datav-virtual-scroll {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  mask-image: linear-gradient(to bottom, black 80%, transparent 100%);
  -webkit-mask-image: linear-gradient(to bottom, black 80%, transparent 100%);
}

.datav-virtual-scroll__header {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.datav-virtual-scroll__body {
  flex: 1 1 0;
  position: relative;
  overflow: hidden;
}

.datav-virtual-scroll__row {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  border-width: 1px 0;
  border-style: solid;
}

.datav-virtual-scroll__cell {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.datav-virtual-scroll__empty {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 深色主题：demo0 贸易表 */
.datav-virtual-scroll.is-dark {
  color: #fff;
}

.datav-virtual-scroll.is-dark .datav-virtual-scroll__header {
  height: 48px;
  padding: 0 0.75rem;
  font-size: 1rem;
  line-height: 1.5rem;
  color: #fff;
}

.datav-virtual-scroll.is-dark .datav-virtual-scroll__row {
  margin: 2px 0;
  padding: 0 0.75rem;
  font-size: 0.9375rem;
  line-height: 1.5rem;
  border-color: rgba(255, 255, 255, 0.1);
}

.datav-virtual-scroll.is-dark .datav-virtual-scroll__row:nth-child(even) {
  border-color: transparent;
}

/* 浅色主题：demo1 专利表 */
.datav-virtual-scroll.is-light {
  color: #000;
}

.datav-virtual-scroll.is-light .datav-virtual-scroll__header {
  height: 40px;
  padding-inline: 0.5rem;
  font-size: 0.875rem;
  line-height: 1.25rem;
  color: rgba(0, 0, 0, 0.6);
}

.datav-virtual-scroll.is-light .datav-virtual-scroll__row {
  margin: 2px;
  padding-inline: 0.5rem;
  font-size: 0.875rem;
  line-height: 1.25rem;
  border-color: rgba(0, 0, 0, 0.1);
}

.datav-virtual-scroll.is-light .datav-virtual-scroll__row:nth-child(odd) {
  border-color: rgba(0, 0, 0, 0.1);
}

.datav-virtual-scroll.is-light .datav-virtual-scroll__row:nth-child(even) {
  border-color: transparent;
}

.datav-virtual-scroll__empty {
  color: rgba(0, 0, 0, 0.5);
}

.datav-virtual-scroll.is-dark .datav-virtual-scroll__empty {
  color: rgba(255, 255, 255, 0.5);
}
</style>
