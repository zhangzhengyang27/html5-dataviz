<script setup lang="ts">
import { computed } from 'vue'
import type { HTMLAttributes } from 'vue'
import { ICON_CODEPOINTS } from './icon-codepoints'

interface Props {
  /** Material Symbols 图标名。支持的前缀：
   *  - `ms:<name>` (推荐简写，如 `ms:search`、`ms:arrow_forward`)
   *  - `material-symbols:<name>` (完整前缀，向后兼容)
   *  - 无前缀 (直接传图标名，如 `search`)
   */
  icon: string
  /** Icon size in pixels (default: 20) */
  size?: number | string
  /** 透传给根元素的 class。支持字符串 / 数组 / 对象（与原生 :class 一致） */
  class?: HTMLAttributes['class']
}

const props = withDefaults(defineProps<Props>(), {
  size: 20,
})

const sizeValue = computed(() => {
  if (typeof props.size === 'number') return props.size
  const parsed = parseInt(props.size, 10)
  return Number.isNaN(parsed) ? 20 : parsed
})

/**
 * 从 icon prop 中提取 Material Symbols 字体 ligature 名称。
 * - `ms:arrow_forward` → `arrow_forward`
 * - `material-symbols:arrow-forward` → `arrow_forward`（横线转下划线）
 * - `search` → `search`
 */
const iconName = computed(() => {
  let name = props.icon
  if (name.startsWith('ms:')) {
    name = name.slice(3)
  } else if (name.startsWith('material-symbols:')) {
    name = name.slice('material-symbols:'.length)
  }
  // Material Symbols 字体 ligature 使用下划线命名
  return name.replace(/-/g, '_')
})

// 子集字体按码点渲染（保留 ligature 会让 GSUB 闭包把全量 6000+ 图标带回来）。
// 未知名称回退 help，胜过把 `some_icon` 原样显示成一串字母。
const iconChar = computed(() => {
  const char = ICON_CODEPOINTS[iconName.value]
  if (!char && import.meta.env.DEV) {
    console.warn(`[AppIcon] 未收录的图标 "${props.icon}"，请重跑 npm run icons:subset`)
  }
  return char ?? ICON_CODEPOINTS.help
})
</script>

<template>
  <span
    class="material-symbols-outlined"
    :class="$props.class"
    :style="{ fontSize: `${sizeValue}px` }"
    :data-icon="iconName"
    aria-hidden="true"
    >{{ iconChar }}</span
  >
</template>
