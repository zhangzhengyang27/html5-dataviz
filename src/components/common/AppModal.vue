<script setup lang="ts">
/**
 * AppModal - 项目级对话框封装（基于 xy-modal）
 *
 * 内置 6.9 设计规范样式：玻璃面板容器 + 统一圆角字体。
 * 透传 xy-modal 的所有 props / events / slots（v-model:open, title, footer, width 等）。
 *
 * 用法：
 *   <AppModal v-model:open="visible" title="确认操作" @ok="handleOk">
 *     <p>确定要执行此操作吗？</p>
 *   </AppModal>
 */
import { computed, useAttrs, useSlots } from 'vue'

defineOptions({ inheritAttrs: false })

const attrs = useAttrs()
const slots = useSlots()

/**
 * xy-modal 底层 dialog 的 footer 渲染逻辑为 `footer = slots.footer?.()`（解构默认值），
 * 仅当 footer prop 为 undefined 时才会回退到 #footer 插槽；
 * 若传入 :footer="null"（null !== undefined），footer 被置为 null，
 * 导致自定义 #footer 插槽也不渲染。因此当提供了 #footer 插槽时，
 * 剔除 footer 属性，保证自定义页脚正常渲染；未提供时保持原样（:footer="null" 可隐藏默认按钮）。
 */
const modalAttrs = computed(() => {
  if (slots.footer && attrs.footer === null) {
    const { footer: _footer, ...rest } = attrs
    return rest
  }
  return attrs
})
</script>

<template>
  <xy-modal v-bind="modalAttrs" :wrap-class-name="'app-modal-wrap'">
    <template v-for="(_, name) in $slots" #[name]="slotData">
      <slot :name="name" v-bind="slotData ?? {}" />
    </template>
  </xy-modal>
</template>

<style>
/* 浮层渲染到 body，不能用 scoped */
.app-modal-wrap .xy-modal-content {
  background: rgb(var(--m3-surface-container-rgb) / 0.92);
  backdrop-filter: blur(24px) saturate(140%);
  -webkit-backdrop-filter: blur(24px) saturate(140%);
  border: 1px solid rgb(var(--m3-outline-variant-rgb) / 0.4);
  border-radius: var(--radius-lg);
  box-shadow: 0 16px 48px rgb(var(--color-shadow-rgb) / 0.25);
}

.app-modal-wrap .xy-modal-header {
  border-bottom: 1px solid rgb(var(--m3-outline-variant-rgb) / 0.3);
}

.app-modal-wrap .xy-modal-title {
  font-family: var(--font-heading, var(--font-body));
  font-size: 1rem;
  font-weight: 600;
  color: rgb(var(--color-text-rgb));
}

.app-modal-wrap .xy-modal-body {
  font-family: var(--font-body);
  font-size: 0.875rem;
  color: rgb(var(--color-text-rgb) / 0.85);
}

.app-modal-wrap .xy-modal-footer {
  border-top: 1px solid rgb(var(--m3-outline-variant-rgb) / 0.3);
}

.app-modal-wrap .xy-modal-close {
  color: rgb(var(--color-text-secondary-rgb) / 0.6);
  border-radius: var(--radius);
  transition: color var(--duration-base) var(--ease-out);
}

.app-modal-wrap .xy-modal-close:hover {
  color: rgb(var(--color-text-rgb));
  background: rgb(var(--color-primary-rgb) / 0.06);
}

/* 浅色模式 */
.light .app-modal-wrap .xy-modal-content {
  background: rgb(255 255 255 / 0.95);
  border-color: rgb(var(--m3-outline-variant-rgb) / 0.3);
}
</style>
