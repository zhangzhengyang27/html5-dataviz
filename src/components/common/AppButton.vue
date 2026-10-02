<script setup lang="ts">
/**
 * AppButton - 项目级按钮封装（基于 xy-button）
 *
 * 内置 6.9 设计规范的三种视觉变体，页面无需重复写样式：
 *   - glass（默认）：玻璃拟态背景 + hover 主色光晕
 *   - primary：主色渐变 + 白色文字 + 阴影
 *   - text：极简文字按钮
 *
 * 透传 xy-button 的所有 props / events / slots（size, disabled, loading, danger, block 等）。
 *
 * 用法：
 *   <AppButton @click="save">保存</AppButton>
 *   <AppButton variant="primary" :loading="saving">提交</AppButton>
 *   <AppButton variant="text" size="small">取消</AppButton>
 */
import { computed } from 'vue'

interface Props {
  /** 视觉变体 */
  variant?: 'glass' | 'primary' | 'text' | 'pill' | 'pill-muted'
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'glass',
})

defineOptions({ inheritAttrs: false })

const variantClass = computed(() => `app-btn--${props.variant}`)
</script>

<template>
  <xy-button v-bind="$attrs" class="app-btn" :class="variantClass">
    <template v-for="(_, name) in $slots" #[name]="slotData">
      <slot :name="name" v-bind="slotData ?? {}" />
    </template>
  </xy-button>
</template>

<style scoped>
/* 基础重置 */
.app-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  font-family: var(--font-body);
  font-weight: 600;
  border-radius: 10px;
  transition:
    background var(--duration-base) var(--ease-out),
    color var(--duration-base) var(--ease-out),
    border-color var(--duration-base) var(--ease-out),
    box-shadow var(--duration-base) var(--ease-out),
    transform var(--duration-base) var(--ease-out);
}

/* Glass 变体（默认）：玻璃拟态操作按钮 */
.app-btn--glass {
  padding: 8px 16px;
  background: rgb(var(--color-surface-glass-rgb) / var(--color-surface-glass-alpha, 1));
  color: rgb(var(--color-text-secondary-rgb) / 0.9);
  border: 1px solid rgb(var(--color-border-glass-rgb) / var(--color-border-glass-alpha, 1));
  font-size: 0.875rem;
}

.app-btn--glass:hover {
  background: rgb(var(--color-primary-rgb) / 0.08);
  color: rgb(var(--color-primary-rgb));
  border-color: rgb(var(--color-primary-rgb) / 0.25);
  box-shadow: 0 0 16px rgb(var(--color-primary-rgb) / 0.1);
}

.app-btn--glass:active {
  transform: scale(0.97);
}

/* Primary 变体：主色渐变 CTA */
.app-btn--primary {
  background: linear-gradient(
    135deg,
    rgb(var(--color-primary-rgb)),
    rgb(var(--color-secondary-rgb, var(--color-primary-rgb)))
  ) !important;
  color: #fff !important;
  border: none !important;
  box-shadow: 0 4px 14px rgb(var(--color-primary-rgb) / 0.4);
}

.app-btn--primary:hover {
  box-shadow: 0 6px 20px rgb(var(--color-primary-rgb) / 0.5);
  transform: translateY(-1px);
}

.app-btn--primary:active {
  transform: translateY(0) scale(0.98);
}

/* Text 变体：极简文字按钮 */
.app-btn--text {
  background: transparent !important;
  border: none !important;
  box-shadow: none !important;
  color: rgb(var(--color-text-secondary-rgb) / 0.8);
  padding: 4px 8px;
}

.app-btn--text:hover {
  color: rgb(var(--color-primary-rgb));
  background: rgb(var(--color-primary-rgb) / 0.06) !important;
}

/* Pill 变体：药丸形操作按钮（预设/查看代码等场景） */
.app-btn--pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 12px;
  border-radius: 9999px;
  border: 1px solid rgb(var(--color-primary-rgb) / 0.35);
  background: rgb(var(--color-primary-rgb) / 0.12);
  color: rgb(var(--color-primary-rgb));
  font-size: 0.6875rem;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  flex-shrink: 0;
}

.app-btn--pill:hover {
  background: rgb(var(--color-primary-rgb) / 0.2);
  border-color: rgb(var(--color-primary-rgb) / 0.55);
  box-shadow: 0 0 16px rgb(var(--color-primary-rgb) / 0.18);
}

.app-btn--pill:active {
  transform: scale(0.96);
}

/* Pill Muted 变体：药丸形低强调按钮（用于与 pill 搭配的非激活/辅助操作） */
.app-btn--pill-muted {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 12px;
  border-radius: 9999px;
  border: 1px solid rgb(var(--color-border-glass-rgb) / 0.08);
  background: rgb(var(--color-surface-rgb) / 0.6);
  color: rgb(var(--color-text-secondary-rgb));
  font-size: 0.6875rem;
  font-weight: 600;
  line-height: 1;
  white-space: nowrap;
  flex-shrink: 0;
}

.app-btn--pill-muted:hover {
  background: rgb(var(--color-primary-rgb) / 0.1);
  border-color: rgb(var(--color-primary-rgb) / 0.4);
  color: rgb(var(--color-primary-rgb));
}

.app-btn--pill-muted:active {
  transform: scale(0.96);
}

/* 浅色模式微调 */
:global(.light) .app-btn--glass {
  background: rgb(var(--color-surface-glass-rgb) / 0.9);
  border-color: rgb(var(--color-border-glass-rgb) / 0.8);
}
</style>
