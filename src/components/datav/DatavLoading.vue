<!--
  加载组件 (Loading Component)
  功能：提供美观的双圆环旋转加载动画，支持自定义提示文本、尺寸、颜色和动画速度
  特点：
    - 使用 SVG 实现平滑的动画效果
    - 双圆环内外相反方向旋转，增强视觉效果
    - 颜色渐变动画，提升视觉吸引力
    - 通过插槽支持自定义加载提示文本
    - 支持自定义 SVG 尺寸（width、height）
    - 支持自定义内外圈颜色（outsideColor、insideColor）
    - 支持自定义动画持续时间（duration）
-->
<template>
  <div class="w-full h-full flex flex-col justify-center items-center">
    <!-- SVG 动画加载器 - 双圆环旋转动画 -->
    <svg :width="width" :height="height" viewBox="0 0 50 50" preserveAspectRatio="xMidYMid meet">
      <!-- 外圈圆环 - 顺时针旋转，颜色渐变动画 -->
      <circle
        cx="25"
        cy="25"
        r="22"
        fill="none"
        stroke-width="3"
        :stroke="outsideColor"
        stroke-dasharray="34"
        stroke-linecap="round"
      >
        <!-- 旋转动画：从 0° 旋转到 360°，以 (25, 25) 为中心点，持续时间由 duration 属性控制，无限循环 -->
        <animateTransform
          attributeName="transform"
          type="rotate"
          from="0 25 25"
          to="360 25 25"
          :dur="`${+duration}s`"
          repeatCount="indefinite"
        />
        <!-- 颜色渐变动画：在外圈颜色和内圈颜色之间循环变化，持续时间是旋转动画的 2 倍，无限循环 -->
        <animate
          attributeName="stroke"
          :values="outsideColorAnimation"
          :dur="`${+duration * 2}s`"
          repeatCount="indefinite"
        />
      </circle>

      <!--
        内圈圆环 - 逆时针旋转，颜色渐变动画（与外圈相反方向）
        from="0 25 25" to="360 25 25" 这里的 25 25 是改变圆心
        stroke-linecap="round" 这个属性的作用是将线条的边缘变成圆角
      -->
      <circle
        cx="25"
        cy="25"
        r="12"
        fill="none"
        stroke-width="3"
        :stroke="insideColor"
        stroke-dasharray="19"
        stroke-linecap="round"
      >
        <!-- 旋转动画：从 360° 旋转到 0°，与外圈方向相反，创建视觉对比效果 -->
        <animateTransform
          attributeName="transform"
          type="rotate"
          values="360 25 25;0 25 25"
          :dur="`${+duration}s`"
          repeatCount="indefinite"
        />
        <!-- 颜色渐变动画：在内圈颜色和外圈颜色之间循环变化，持续时间是旋转动画的 2 倍，无限循环 -->
        <animate
          attributeName="stroke"
          :values="insideColorAnimation"
          :dur="`${+duration * 2}s`"
          repeatCount="indefinite"
        />
        <!-- 注意：from 和 to 的值也可以用 values 来替换 -->
      </circle>
    </svg>

    <!-- 加载提示文本区域 - 支持通过插槽自定义提示内容 -->
    <div class="text-[15px]">
      <slot></slot>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    width?: number | string
    height?: number | string
    /** 外圈圆环颜色 */
    outsideColor?: string
    /** 内圈圆环颜色 */
    insideColor?: string
    duration?: number | string
  }>(),
  {
    width: 50,
    height: 50,
    outsideColor: '#3be6cb',
    insideColor: '#02bcfe',
    duration: 2,
  }
)

/** 外圈颜色渐变动画值，在外圈颜色和内圈颜色之间循环变化 */
const outsideColorAnimation = computed(
  () => `${props.outsideColor};${props.insideColor};${props.outsideColor}`
)

/** 内圈颜色渐变动画值，在内圈颜色和外圈颜色之间循环变化 */
const insideColorAnimation = computed(
  () => `${props.insideColor};${props.outsideColor};${props.insideColor}`
)
</script>
