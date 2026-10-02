<!--
  增长指标组件
  功能：展示增长/下降指标，包含标签、数值和方向箭头
  用于显示同比/环比等增长数据
-->
<template>
  <div class="flex items-center text-xs mt-0.5 text-gray-600">
    <!-- 标签 -->
    <span>{{ label }}</span>
    <!-- 数值（带符号） -->
    <span class="ml-1.5 text-gray-800 font-bold">{{ formattedValue }}</span>
    <!-- 方向箭头 -->
    <div
      :class="[
        'w-0 h-0 border-[3px] ml-1.5',
        arrowType === 'increase'
          ? 'border-t-transparent border-x-transparent border-b-red-500 mb-0.5'
          : 'border-b-transparent border-x-transparent border-t-green-500 mt-0.5',
      ]"
    />
  </div>
</template>

<script setup>
import { computed } from 'vue'

/**
 * 组件属性定义
 * @property {string} label - 标签文本（如：日同比、月同比）
 * @property {string|number} value - 数值
 * @property {string} type - 类型（可选）：'increase' 表示增长（红色向下箭头），'decrease' 表示下降（绿色向上箭头）。如果不提供，将根据 value 的正负自动判断
 * @property {boolean} showSign - 是否显示符号，默认 true
 * @property {boolean} reverseLogic - 是否反转逻辑（默认 false：正数为增长，负数为下降；true：正数为下降，负数为增长）
 */
const props = defineProps({
  label: {
    type: String,
    required: true,
  },
  value: {
    type: [String, Number],
    required: true,
  },
  type: {
    type: String,
    required: false,
    default: null,
    validator: (value) => !value || ['increase', 'decrease'].includes(value),
  },
  showSign: {
    type: Boolean,
    default: true,
  },
  reverseLogic: {
    type: Boolean,
    default: false,
  },
})

/**
 * 格式化后的数值
 * 根据 showSign 属性决定是否添加 '+' 号，并自动添加 '%' 符号
 */
const formattedValue = computed(() => {
  const num = typeof props.value === 'string' ? parseFloat(props.value) : props.value
  const sign = props.showSign && num > 0 ? '+' : ''
  return `${sign}${props.value}%`
})

/**
 * 自动判断箭头类型
 * 根据 value 的正负和 reverseLogic 判断箭头方向
 * 如果不提供 type，则自动判断：正数为 increase（红色向下），负数为 decrease（绿色向上）
 */
const arrowType = computed(() => {
  // 如果提供了 type，直接使用
  if (props.type) {
    return props.type
  }

  // 否则根据 value 自动判断
  const num = typeof props.value === 'string' ? parseFloat(props.value) : props.value
  const isPositive = num > 0

  // 如果 reverseLogic 为 true，则反转逻辑（例如退货率：正数为坏事，负数为好事）
  if (props.reverseLogic) {
    return isPositive ? 'increase' : 'decrease'
  }

  // 默认逻辑：正数为增长（increase），负数为下降（decrease）
  return isPositive ? 'increase' : 'decrease'
})
</script>
