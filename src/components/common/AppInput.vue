<script setup lang="ts">
/**
 * AppInput - 项目级输入框封装（基于 Element Plus el-input）
 *
 * 内置 6.9 设计规范样式：surface 背景 + radius-md + focus 主色光环。
 * 透传 el-input 的所有 props / events / slots（v-model, placeholder, type, size, clearable 等）。
 *
 * 多行场景：传入 rows 属性时自动以 textarea 渲染（等价于直接传 type="textarea"）。
 *
 * 用法：
 *   <AppInput v-model="keyword" type="search" placeholder="搜索..." />
 *   <AppInput v-model="code" rows="8" placeholder="请输入" />  ← 多行
 */
import { computed, ref } from 'vue'
// 显式引入组件本体：vitest 的 SSR 转换中 unplugin-vue-components 的 resolver 不生效，
// 依赖它会得到未注册标签；样式在 main.ts 全局引入（vitest 不加载 main.ts，且 node_modules
// 里的 .css 链在 vitest 下无法 import）
import { ElInput } from 'element-plus/es/components/input/index.mjs'

defineOptions({ inheritAttrs: false })

interface Props {
  /** 传入即视为多行输入，渲染为 textarea（字符串数字也会归一化） */
  rows?: number | string
}

const props = withDefaults(defineProps<Props>(), {})

const isMultiline = computed(() => props.rows !== undefined)

const rowsValue = computed(() => (props.rows === undefined ? undefined : Number(props.rows)))

const inputRef = ref<{ focus: () => void } | null>(null)

defineExpose({
  /** 聚焦内部输入框（转发 el-input 实例的 focus 方法） */
  focus: () => inputRef.value?.focus(),
})
</script>

<template>
  <el-input
    v-if="isMultiline"
    ref="inputRef"
    v-bind="$attrs"
    type="textarea"
    :rows="rowsValue"
    class="app-input app-input--textarea"
  >
    <template v-for="(_, name) in $slots" #[name]="slotData">
      <slot :name="name" v-bind="slotData ?? {}" />
    </template>
  </el-input>
  <el-input v-else ref="inputRef" v-bind="$attrs" class="app-input">
    <template v-for="(_, name) in $slots" #[name]="slotData">
      <slot :name="name" v-bind="slotData ?? {}" />
    </template>
  </el-input>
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

/* 穿透 el-input 内部样式：el 用 inset box-shadow 画边框、自带背景，
   外观统一由外层 .app-input 承担，内部只保留排版 */
.app-input :deep(.el-input__wrapper) {
  height: 100%;
  padding: 0 12px;
  background: transparent;
  box-shadow: none !important;
}

.app-input :deep(.el-input__inner) {
  height: 100%;
  background: transparent;
  box-shadow: none;
  color: rgb(var(--color-text-rgb));
  font-family: inherit;
  font-size: inherit;
}

.app-input :deep(.el-input__inner::placeholder),
.app-input :deep(.el-textarea__inner::placeholder) {
  /* 0.5 在白底上只有约 2.5:1，低于 4.5:1 的正文对比度门槛；0.9 兼顾“弱于正文”与可读 */
  color: rgb(var(--color-text-secondary-rgb) / 0.9);
}

/* type="search" 时隐藏浏览器自带清除按钮，避免与调用方自定义清除控件重复 */
.app-input :deep(input[type='search'])::-webkit-search-cancel-button,
.app-input :deep(input[type='search'])::-webkit-search-decoration {
  -webkit-appearance: none;
  appearance: none;
}

/* 浅色模式 */
:global(.light) .app-input {
  background: rgb(255 255 255 / 0.95);
  border-color: rgb(var(--color-border-glass-rgb) / 0.3);
}

/* 多行变体：舒适的行高 + 允许纵向拖拽 */
.app-input--textarea {
  line-height: 1.6;
}

.app-input--textarea :deep(.el-textarea__inner) {
  min-height: 100%;
  padding: 8px 12px;
  background: transparent;
  box-shadow: none !important;
  border: none;
  color: rgb(var(--color-text-rgb));
  font-family: inherit;
  font-size: inherit;
  line-height: 1.6;
  resize: vertical;
}
</style>
