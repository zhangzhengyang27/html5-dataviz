<!--
  用户总数统计组件 (TotalUser Component)
  功能：展示外卖用户总数统计卡片，包含用户总数、增长率信息和进度条
  特点：
    - 显示用户总数（使用数字动画效果）
    - 显示每日增长率和每月增长率
    - 使用进度条可视化展示每日增长率
    - 深色背景设计，适合数据可视化大屏
  组件依赖：
    - count-to: 数字动画组件，用于平滑过渡显示数字
-->
<template>
  <div
    class="w-full h-full bg-[rgb(66,68,70)] shadow-[0_10px_10px_rgba(0,0,0,0.3)] px-10 py-5 box-border"
  >
    <!-- 标题 -->
    <div class="text-[32px]">外卖用户总数</div>

    <!-- 副标题 -->
    <div class="text-[16px] tracking-[1px] mt-2.5">User Total Count</div>

    <!-- 总数显示 -->
    <div class="font-[DIN] text-[68px] font-extrabold tracking-[2px] py-2.5">
      <CountTo :startVal="startVal" :endVal="todayUser" :duration="1000" />
    </div>

    <!-- 增长率文本 -->
    <div class="text-[28px] font-[DIN] tracking-[2px]">
      <span class="text-[rgb(197,251,121)]">
        每日增长率:
        <CountTo
          :startVal="startPercent"
          :endVal="growthLastDay"
          :duration="1000"
          :decimals="2"
          suffix="%"
        />
      </span>
      <span class="text-[rgb(99,169,0)] ml-2.5">
        每月增长率:
        <CountTo
          :startVal="startPercent2"
          :endVal="growthLastMonth"
          :duration="1000"
          :decimals="2"
          suffix="%"
        />
      </span>
    </div>

    <!-- 增长率进度条 -->
    <div class="w-full h-5 box-border border border-white mt-5">
      <div class="h-full p-0.5 box-border overflow-hidden">
        <div
          class="h-full bg-[rgb(150,150,150)] transition-all duration-1000 ease-linear"
          :style="{ width: `${progressWidth}%` }"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import CountTo from '@/components/datav/DatavCountTo.vue'

const props = defineProps({
  /**
   * 今日用户总数
   * @type {number}
   * @default 0
   */
  todayUser: {
    type: Number,
    default: 0,
  },
  /**
   * 每日增长率（百分比）
   * @type {number}
   * @default 0
   */
  growthLastDay: {
    type: Number,
    default: 0,
  },
  /**
   * 每月增长率（百分比）
   * @type {number}
   * @default 0
   */
  growthLastMonth: {
    type: Number,
    default: 0,
  },
})

/** 用户总数的起始值（用于动画） */
const startVal = ref(0)

/** 每日增长率的起始值（用于动画） */
const startPercent = ref(0)

/** 每月增长率的起始值（用于动画） */
const startPercent2 = ref(0)

/** 限制进度条宽度在 0-100% 之间 */
const progressWidth = computed(() => {
  const value = Number(props.growthLastDay) || 0
  return Math.max(0, Math.min(100, value))
})

/** 监听 todayUser 变化，更新动画起始值 当数值变化时，使用旧值作为动画起始值，实现平滑过渡 */
watch(
  () => props.todayUser,
  (newVal, oldVal) => {
    startVal.value = oldVal ?? 0
  }
)

/** 监听 growthLastDay 变化，更新动画起始值 */
watch(
  () => props.growthLastDay,
  (newVal, oldVal) => {
    startPercent.value = oldVal ?? 0
  }
)

/** 监听 growthLastMonth 变化，更新动画起始值 */
watch(
  () => props.growthLastMonth,
  (newVal, oldVal) => {
    startPercent2.value = oldVal ?? 0
  }
)
</script>
