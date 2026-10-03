<!--
  通用卡片组件
  功能：提供统一的数据卡片展示样式
  包含：标题、数值、图表区域（插槽）、分隔线、底部信息（插槽）
-->
<template>
  <div class="common-card">
    <!-- 卡片标题 -->
    <div class="text-sm text-gray-500">{{ title }}</div>
    <!-- 主要数值 -->
    <div class="text-[25px] text-black mt-1.5 tracking-wide">{{ value }}</div>
    <!-- 图表区域 - 通过插槽传入图表组件 -->
    <div class="w-full" style="height: 50px">
      <slot></slot>
    </div>
    <!-- 分隔线 -->
    <div class="my-2.5 border-t border-gray-200"></div>
    <!-- 底部信息 - 通过插槽传入对比数据等 -->
    <slot name="footer"></slot>
  </div>
</template>

<script setup>
/**
 * 组件属性定义
 * @property {string} title - 卡片标题
 * @property {string|number} value - 主要数值
 */
defineProps({
  title: String,
  value: [String, Number],
})
</script>
