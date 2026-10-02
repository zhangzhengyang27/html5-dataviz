<!--
  SVG 图标组件 (Icon Component)
  功能：用于显示 SVG 图标，支持通过 SVG sprite 方式引用图标
  特点：
    - 使用 SVG `<use>` 元素引用 SVG sprite 中的图标
    - 支持自定义图标名称和前缀
    - 支持自定义样式（通过 style 属性）
    - 图标颜色继承父元素的文本颜色（fill: currentColor）
    - 图标尺寸自适应容器大小（width: 100%, height: 100%）
-->
<template>
  <div class="inline-block" :style="style">
    <svg
      class="w-full h-full align-[-0.15em] fill-current overflow-hidden"
      aria-hidden="true"
      focusable="false"
    >
      <use :href="iconName"></use>
    </svg>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  /** 图标名称 */
  name: string
  /** 图标前缀 */
  prefix?: string
  /** 自定义样式对象 */
  style?: Record<string, string>
}>()

const prefix = computed(() => props.prefix ?? 'icon-')

/**
 * 计算图标 ID。格式：`#${prefix}${name}`
 * 例如：prefix='icon-', name='home' => '#icon-home'
 */
const iconName = computed(() => `#${prefix.value}${props.name}`)
</script>
