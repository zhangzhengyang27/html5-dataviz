<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'
import AppIcon from '@/components/common/AppIcon.vue'
import TrustBadge from '@/components/common/TrustBadge.vue'
import type { TrustRecord } from '@/types/trust'

/**
 * 图表库卡片：缩略图 + 标题 + 英文名。
 * 只负责渲染，缩略图失败由父级记录（同一示例在多页复用时状态只存一份）。
 */
defineProps<{
  to: RouteLocationRaw
  title: string
  titleEn?: string
  description?: string
  thumbSrc: string
  thumbFailed: boolean
  /** 只有进入 Top 100 审计的示例才有记录；列表不伪造“已验证” */
  trust?: TrustRecord | null
}>()

defineEmits<{
  (e: 'thumb-error'): void
}>()
</script>

<template>
  <RouterLink class="chart-item" :to="to">
    <article class="chart-card">
      <div class="chart-card__preview">
        <div v-if="thumbFailed" class="chart-card__placeholder">
          <AppIcon icon="ms:insert_chart" :size="34" />
          <span>示例图待补</span>
        </div>
        <img
          v-else
          :src="thumbSrc"
          :alt="title"
          class="chart-card__thumb"
          loading="lazy"
          @error="$emit('thumb-error')"
        />
        <TrustBadge
          v-if="trust"
          class="chart-card__trust"
          :record="trust"
          overlay
        />
      </div>
    </article>
    <div class="chart-item__meta">
      <h3 class="chart-item__title card-title">{{ title }}</h3>
      <p v-if="titleEn" class="chart-item__subtitle">{{ titleEn }}</p>
      <p v-else-if="description" class="chart-item__subtitle">{{ description }}</p>
    </div>
  </RouterLink>
</template>

<style scoped>
.chart-item {
  display: flex;
  flex-direction: column;
  gap: 12px;
  /* 整项是 RouterLink：标题/标签也在链接内，保留鼠标与键盘可达性 */
  color: inherit;
  text-decoration: none;
  border-radius: var(--radius-lg);
}

.chart-item:focus-visible {
  outline: none;
}

.chart-item:focus-visible .chart-card {
  outline: 2px solid rgb(var(--color-primary-rgb) / 0.75);
  outline-offset: 3px;
}

.chart-card {
  position: relative;
  display: flex;
  flex-direction: column;
  /* 收到 12px：大圆角 + 浮起阴影是模板站观感，编辑式网格更依赖发丝边与间距 */
  border-radius: var(--radius-md);
  background: rgb(var(--color-surface-rgb));
  border: 1px solid rgb(var(--color-border-glass-rgb) / var(--color-border-glass-alpha, 1));
  overflow: hidden;
  cursor: pointer;
  transition:
    transform var(--duration-smooth) var(--ease-spring),
    box-shadow var(--duration-smooth) var(--ease-out),
    border-color var(--duration-base) var(--ease-out);
}

.chart-item:hover .chart-card,
.chart-item:focus-visible .chart-card {
  transform: translateY(-2px);
  box-shadow: var(--shadow-card-hover);
  border-color: rgb(var(--color-primary-rgb) / 0.25);
}

.chart-card__preview {
  position: relative;
  width: 100%;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  background: rgb(var(--color-surface-rgb));
  display: flex;
  align-items: center;
  justify-content: center;
}

.chart-card__trust {
  position: absolute;
  top: 9px;
  right: 9px;
  /* 卡片整体是 RouterLink：徽章只做信息展示，不抢点击与键盘焦点 */
  pointer-events: none;
}

.chart-card__thumb {
  width: 100%;
  height: 100%;
  /* antv 缩略图为超宽横幅（3.6:1~4.7:1），contain 会上下留大片空白，改用 cover 铺满裁剪 */
  object-fit: cover;
  object-position: center;
  transition: transform 0.3s ease;
}

.chart-item:hover .chart-card__thumb,
.chart-item:focus-visible .chart-card__trust {
  position: absolute;
  top: 9px;
  right: 9px;
  /* 卡片整体是 RouterLink：徽章只做信息展示，不抢点击与键盘焦点 */
  pointer-events: none;
}

.chart-card__thumb {
  transform: scale(1.05);
}

.chart-card__placeholder {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  height: 100%;
  font-size: 0.7rem;
  letter-spacing: 0.04em;
  background:
    radial-gradient(circle at 50% 30%, rgb(var(--color-primary-rgb) / 0.08), transparent 60%),
    rgb(var(--color-surface-bright-rgb));
  color: rgb(var(--color-text-secondary-rgb) / 0.55);
}

/* 暗色下缩略图多是白底截图，轻微压亮度，避免整片网格刺眼 */
:global(.dark) .chart-card__trust {
  position: absolute;
  top: 9px;
  right: 9px;
  /* 卡片整体是 RouterLink：徽章只做信息展示，不抢点击与键盘焦点 */
  pointer-events: none;
}

.chart-card__thumb {
  filter: brightness(0.9);
}

.chart-item__meta {
  padding: 0 4px;
}

.chart-item__title {
  margin: 0 0 3px;
  line-height: 1.4;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.chart-item__subtitle {
  margin: 0;
  font-size: 0.6875rem;
  line-height: 1.4;
  color: rgb(var(--color-text-secondary-rgb));
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

@media (max-width: 480px) {
  /* 390px 下 24 张 ECharts 卡有 5 个标题溢出；两行截断比单行省略更可读 */
  .chart-item__title {
    display: -webkit-box;
    white-space: normal;
    overflow: hidden;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    line-clamp: 2;
  }
}
</style>
