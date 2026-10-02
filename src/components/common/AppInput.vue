<script setup lang="ts">
/**
 * AppInput - 项目级输入框封装（基于 xy-input / xy-textarea）
 *
 * 内置 6.9 设计规范样式：surface 背景 + radius-md + focus 主色光环。
 * 透传 xy-input 的所有 props / events / slots（v-model:value, placeholder, type, size, allowClear 等）。
 *
 * 多行场景：传入 rows 属性时自动渲染 xy-textarea（xy-input 只渲染单行 <input>，
 * 会静默忽略 rows 并在粘贴多行文本时剥离换行符，故必须切换到 textarea）。
 *
 * 用法：
 *   <AppInput v-model:value="keyword" placeholder="搜索..." allow-clear />
 *   <AppInput v-model:value="code" rows="8" placeholder="请输入" />  ← 多行
 */
import { computed, useAttrs } from 'vue'

defineOptions({ inheritAttrs: false })

const attrs = useAttrs()

/** 传入 rows 视为多行输入，渲染 xy-textarea 而非单行 xy-input */
const isMultiline = computed(() => 'rows' in attrs)
</script>

<template>
  <xy-textarea v-if="isMultiline" v-bind="$attrs" class="app-input app-input--textarea">
    <template v-for="(_, name) in $slots" #[name]="slotData">
      <slot :name="name" v-bind="slotData ?? {}" />
    </template>
  </xy-textarea>
  <xy-input v-else v-bind="$attrs" class="app-input">
    <template v-for="(_, name) in $slots" #[name]="slotData">
      <slot :name="name" v-bind="slotData ?? {}" />
    </template>
  </xy-input>
</template>

<style scoped>
.app-input {
  border: 1px solid rgb(var(--color-border-glass-rgb) / 0.25);
  border-radius: var(--radius-md);
  background: rgb(var(--color-surface-rgb) / 0.98);
  font-family: var(--font-body);
  font-size: 0.875rem;
  transition:
    border-color var(--duration-base) var(--ease-out),
    box-shadow var(--duration-base) var(--ease-out),
    background var(--duration-base) var(--ease-out);
}

.app-input:hover {
  border-color: rgb(var(--color-border-glass-rgb) / 0.4);
}

.app-input:focus-within {
  border-color: rgb(var(--color-primary-rgb) / 0.5);
  box-shadow: 0 0 0 3px rgb(var(--color-primary-rgb) / 0.1);
  background: rgb(var(--color-surface-rgb));
}

/* 穿透 xiaoye-ui 内部样式，确保暗黑模式文字可见 */
.app-input :deep(.xy-input__inner),
.app-input :deep(input) {
  background: transparent !important;
  color: rgb(var(--color-text-rgb)) !important;
  border: none !important;
  box-shadow: none !important;
}

.app-input :deep(.xy-input__inner::placeholder),
.app-input :deep(input::placeholder) {
  color: rgb(var(--color-text-secondary-rgb) / 0.5) !important;
}

/* 浅色模式 */
:global(.light) .app-input {
  background: rgb(255 255 255 / 0.95);
  border-color: rgb(var(--color-border-glass-rgb) / 0.3);
}

/* 多行变体：舒适的行高 + 允许纵向拖拽 */
.app-input--textarea {
  line-height: 1.6;
  resize: vertical;
}

.app-input--textarea :deep(textarea) {
  line-height: 1.6;
  resize: vertical;
  background: transparent !important;
  color: rgb(var(--color-text-rgb)) !important;
}
</style>
