<script setup lang="ts">
/**
 * 通用页面标题头组件
 *
 * 统一各页面的 header 视觉语言。覆盖三种场景：
 * - simple：简单标题 + 描述（CardGridPage 默认）
 * - elevated：带渐变背景卡片 + 阴影（ExamplesHub 等）
 *
 * 支持 breadcrumb / actions / prefix 等 slot，与 DetailHeader 形成统一族系。
 *
 * 用法：
 * <PageHeader
 *   title="示例库"
 *   :count="348"
 *   count-label="个示例"
 *   variant="elevated"
 * >
 *   <template #breadcrumb>
 *     <Breadcrumb>...</Breadcrumb>
 *   </template>
 *   <template #actions>
 *     <SearchFilterBar />
 *   </template>
 * </PageHeader>
 */
import AppIcon from '@/components/common/AppIcon.vue'
import AppButton from '@/components/common/AppButton.vue'

type PageHeaderVariant = 'simple' | 'elevated'

withDefaults(
  defineProps<{
    /** 主标题 */
    title: string
    /** 副标题（小字，位于标题下方） */
    subtitle?: string
    /** 描述（较长文本，位于标题下方） */
    description?: string
    /** 数量（如示例数） */
    count?: string | number
    /** 数量单位（如"个示例"） */
    countLabel?: string
    /** 小标题（标题上方，如模块名） */
    eyebrow?: string
    /** 视觉变体：simple 无背景，elevated 带渐变背景卡片 */
    variant?: PageHeaderVariant
    /** 是否显示返回按钮 */
    showBack?: boolean
    /** 返回目标路由（showBack 为 true 时生效） */
    backTo?: string
    /** 返回按钮文字 */
    backText?: string
  }>(),
  {
    variant: 'elevated',
    showBack: false,
    backText: '返回',
  }
)

const emit = defineEmits<{
  back: []
}>()

function handleBack() {
  emit('back')
}
</script>

<template>
  <header :class="['page-header', `page-header--${variant}`]">
    <!-- Breadcrumb -->
    <div v-if="$slots.breadcrumb" class="page-header__breadcrumb">
      <slot name="breadcrumb" />
    </div>

    <!-- Back button -->
    <div v-if="showBack" class="page-header__back">
      <AppButton variant="text" size="small" @click="handleBack">
        <AppIcon icon="ms:arrow_back" :size="16" />
        <span style="margin-left: 4px">{{ backText }}</span>
      </AppButton>
    </div>

    <div class="page-header__content">
      <div class="page-header__info">
        <p v-if="eyebrow || $slots.eyebrow" class="page-header__eyebrow">
          <slot name="eyebrow">{{ eyebrow }}</slot>
        </p>

        <h1 class="page-header__title">
          <span v-if="$slots.prefix" class="page-header__prefix">
            <slot name="prefix" />
          </span>
          <span class="page-header__title-text">{{ title }}</span>
          <span v-if="count !== undefined" class="page-header__count">
            <span class="page-header__count-value">{{ count }}</span>
            <span v-if="countLabel" class="page-header__count-label">{{ countLabel }}</span>
          </span>
        </h1>

        <p v-if="subtitle" class="page-header__subtitle">{{ subtitle }}</p>
        <p v-if="description || $slots.description" class="page-header__desc">
          <slot name="description">{{ description }}</slot>
        </p>
      </div>

      <!-- Actions（右侧操作区，如搜索栏、按钮） -->
      <div v-if="$slots.actions" class="page-header__actions">
        <slot name="actions" />
      </div>
    </div>
  </header>
</template>

<style scoped>
.page-header {
  position: relative;
  margin-bottom: var(--space-8);
}

/* ─── Variants ──────────────────────────────────────────────────────────── */
.page-header--simple {
  padding: 0;
}

.page-header--elevated {
  padding: var(--space-8) var(--space-6) var(--space-5);
  border-radius: var(--radius-xl);
  background: rgb(var(--m3-surface-container-rgb) / 0.65);
  backdrop-filter: blur(20px) saturate(140%);
  -webkit-backdrop-filter: blur(20px) saturate(140%);
  border: 1px solid rgb(var(--m3-outline-variant-rgb) / 0.4);
  box-shadow:
    0 8px 32px rgb(var(--color-shadow-rgb) / 0.08),
    inset 0 1px 0 rgb(var(--color-text-rgb) / 0.04);
}

/* ─── Breadcrumb ────────────────────────────────────────────────────────── */
.page-header__breadcrumb {
  margin-bottom: var(--space-4);
}

/* ─── Back ──────────────────────────────────────────────────────────────── */
.page-header__back {
  margin-bottom: var(--space-4);
}

/* ─── Content ───────────────────────────────────────────────────────────── */
.page-header__content {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-6);
  flex-wrap: wrap;
}

.page-header__info {
  flex: 1;
  min-width: 200px;
}

.page-header__eyebrow {
  margin: 0 0 var(--space-2);
  font-family: var(--font-mono);
  font-size: 0.75rem;
  font-weight: 500;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: rgb(var(--color-primary-rgb) / 0.9);
}

.page-header__title {
  display: flex;
  align-items: baseline;
  gap: var(--space-3);
  flex-wrap: wrap;
  margin: 0 0 var(--space-2);
  font-family: var(--font-heading);
  font-size: clamp(1.75rem, 3vw, 2.5rem);
  font-weight: 700;
  letter-spacing: -0.03em;
  line-height: 1.1;
  color: rgb(var(--color-text-rgb));
}

.page-header__prefix {
  display: inline-flex;
  align-items: center;
}

.page-header__count {
  display: inline-flex;
  align-items: baseline;
  gap: var(--space-1);
  font-family: var(--font-mono);
  font-size: 1rem;
  font-weight: 600;
  color: rgb(var(--color-primary-rgb) / 0.9);
}

.page-header__count-label {
  font-family: var(--font-body);
  font-size: 0.8125rem;
  font-weight: 400;
  color: rgb(var(--color-text-secondary-rgb));
}

.page-header__subtitle {
  margin: 0;
  font-family: var(--font-body);
  font-size: 0.9375rem;
  font-weight: 500;
  color: rgb(var(--color-text-secondary-rgb));
}

.page-header__desc {
  margin: 0;
  font-family: var(--font-body);
  font-size: 0.9375rem;
  line-height: 1.6;
  color: rgb(var(--color-text-secondary-rgb) / 0.78);
}

.page-header__actions {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: var(--space-3);
}
</style>
