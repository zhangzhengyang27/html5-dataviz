/** * 通用空状态组件 * 用于数据为空或加载错误时的占位展示 */
<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/common/AppIcon.vue'
import AppButton from '@/components/common/AppButton.vue'
import type { DetailEmptyStateType } from '@/types/refactor'

export interface EmptyStateProps {
  /** 自定义图标（覆盖默认 type 图标） */
  icon?: string
  /** 自定义标题 */
  title?: string
  /** 自定义描述（纯文本） */
  description?: string
  /** 自定义描述（HTML，支持 <code> 等内联标签；会覆盖 description） */
  descriptionHtml?: string
  /** 状态类型：empty/error/loading/not-found */
  type?: DetailEmptyStateType
  /** 紧凑模式：padding 减半，用于详情页/工具页 */
  compact?: boolean
  /** 是否显示重试按钮（仅 error 态） */
  showRetry?: boolean
  /** 重试按钮文案，默认 "重试" */
  retryText?: string
}

const props = withDefaults(defineProps<EmptyStateProps>(), {
  type: 'empty',
  compact: false,
  showRetry: false,
  retryText: '重试',
})

const emit = defineEmits<{
  retry: []
}>()

const defaultConfig: Record<
  DetailEmptyStateType,
  { icon: string; title: string; description: string }
> = {
  empty: {
    icon: 'ms:inbox',
    title: '暂无数据',
    description: '当前没有可显示的内容',
  },
  error: {
    icon: 'ms:error',
    title: '加载失败',
    description: '数据加载出现问题，请稍后重试',
  },
  loading: {
    icon: 'ms:autorenew',
    title: '加载中...',
    description: '正在获取数据，请稍候',
  },
  'not-found': {
    icon: 'ms:explore',
    title: '未找到资源',
    description: '您访问的内容可能已被移除或地址有误',
  },
}

const config = computed(() => defaultConfig[props.type])
const isLoading = computed(() => props.type === 'loading')

function handleRetry() {
  emit('retry')
}
</script>

<template>
  <div :class="['empty-state', { 'empty-state--compact': compact }]">
    <div class="empty-state__halo" aria-hidden="true" />

    <slot>
      <div class="empty-state__icon-wrapper">
        <AppIcon
          v-if="icon || config.icon"
          :icon="icon || config.icon"
          :size="compact ? 36 : 48"
          :class="['empty-state__icon', { 'empty-state__icon--spin': isLoading }]"
        />
      </div>
      <h3 class="empty-state__title">{{ title || config.title }}</h3>
      <p
        v-if="descriptionHtml || description || config.description"
        class="empty-state__description"
      >
        <span v-if="descriptionHtml" v-html="descriptionHtml" />
        <template v-else>{{ description || config.description }}</template>
      </p>

      <div v-if="showRetry && type === 'error'" class="empty-state__action">
        <AppButton size="small" @click="handleRetry">
          <AppIcon icon="ms:refresh" :size="14" />
          <span style="margin-left: 6px">{{ retryText }}</span>
        </AppButton>
      </div>

      <div v-else-if="$slots.action" class="empty-state__action">
        <slot name="action" />
      </div>
    </slot>
  </div>
</template>

<style scoped>
.empty-state {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 64px 24px;
  text-align: center;
  color: rgb(var(--color-text-secondary-rgb));
  animation: empty-state-enter 280ms cubic-bezier(0.16, 1, 0.3, 1) both;
}

.empty-state--compact {
  padding: 32px 16px;
  min-height: 240px;
}

/* 柔和光晕：用 ::before 伪元素，避免污染 slot */
.empty-state__halo {
  position: absolute;
  inset: 0;
  pointer-events: none;
  background: radial-gradient(
    circle at 50% 38%,
    rgb(var(--color-primary-rgb) / 0.08) 0%,
    transparent 55%
  );
  opacity: 0.9;
  z-index: 0;
}

.empty-state > * {
  position: relative;
  z-index: 1;
}

.empty-state__icon-wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 16px;
  opacity: 0.55;
}

.empty-state__icon {
  color: rgb(var(--color-primary-rgb));
  filter: drop-shadow(0 4px 12px rgb(var(--color-primary-rgb) / 0.18));
  transition: opacity 0.2s ease;
}

.empty-state__icon--spin {
  animation: empty-state-spin 1.2s linear infinite;
  opacity: 0.7;
}

.empty-state__title {
  margin: 0 0 8px;
  font-family: var(--font-heading);
  font-size: 1rem;
  font-weight: 600;
  letter-spacing: -0.005em;
  color: rgb(var(--color-text-rgb));
}

.empty-state__description {
  margin: 0;
  font-size: 0.875rem;
  color: rgb(var(--color-text-secondary-rgb));
  opacity: 0.8;
  max-width: 320px;
  line-height: 1.55;
}

.empty-state__description :deep(code) {
  padding: 1px 6px;
  font-family: var(--font-mono);
  font-size: 0.8125rem;
  color: rgb(var(--color-primary-rgb));
  background: rgb(var(--color-primary-rgb) / 0.1);
  border-radius: var(--radius-sm);
  word-break: break-all;
}

.empty-state__action {
  margin-top: 18px;
}

@keyframes empty-state-enter {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes empty-state-spin {
  to {
    transform: rotate(360deg);
  }
}

@media (prefers-reduced-motion: reduce) {
  .empty-state {
    animation: none;
  }

  .empty-state__icon--spin {
    animation: none;
  }
}
</style>
