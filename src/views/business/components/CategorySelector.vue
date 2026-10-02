<!--
  分类选择组件 (CategorySelector Component)
  功能：展示分类列表，支持点击选择、鼠标悬停高亮和自动轮播切换
  特点：
    - 支持点击选择分类项
    - 鼠标悬停时显示悬停状态
    - 自动轮播切换选中项（每 2 秒切换一次）
    - 自定义选中和悬停时的背景颜色
    - 深色背景设计，适合数据可视化大屏
  交互说明：
    - 点击分类项：立即选中该项
    - 鼠标悬停：显示悬停状态背景色
    - 自动轮播：每 2 秒自动切换到下一个分类项
  数据说明：
    - data: 分类数据数组，每个元素为分类名称字符串
    - color: 颜色数组，第一个元素为选中状态的背景色，第二个元素为悬停状态的背景色
-->
<template>
  <div class="flex w-full h-full">
    <div
      v-for="(item, index) in data"
      :key="item"
      class="flex-1 bg-[rgb(53,57,65)] text-[24px] text-[rgb(144,160,174)] cursor-pointer"
      @click="handleClick(index)"
      @mouseenter="handleMouseEnter(index)"
      @mouseleave="handleMouseLeave"
    >
      <!-- 选中状态 -->
      <div
        v-if="index === selected"
        class="flex items-center justify-center w-full h-full text-white"
        :style="{ background: color[0] }"
      >
        {{ item }}
      </div>

      <!-- 悬停状态 -->
      <div
        v-else-if="index === hover"
        class="flex items-center justify-center w-full h-full"
        :style="{ background: color[1] }"
      >
        {{ item }}
      </div>

      <!-- 默认状态 -->
      <div v-else class="flex items-center justify-center w-full h-full">
        {{ item }}
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'

const props = defineProps({
  data: {
    type: Array,
    required: true,
  },
  /**
   * 颜色配置数组
   * @type {Array<string>}
   * @property {string} [0] - 选中状态的背景色，默认 'rgb(140, 160, 173)'
   * @property {string} [1] - 悬停状态的背景色，默认 'rgb(80, 80, 80)'
   */
  color: {
    type: Array,
    default: () => ['rgb(140, 160, 173)', 'rgb(80, 80, 80)'],
  },
})

/** 当前选中的分类索引 */
const selected = ref(0)

/** 当前悬停的分类索引（-1 表示没有悬停） */
const hover = ref(-1)

/** 定时器 ID */
let timer = null

/** 处理点击事件 */
const handleClick = (index) => {
  selected.value = index
}

/** 处理鼠标进入事件：暂停轮播 */
const handleMouseEnter = (index) => {
  hover.value = index
  if (timer) {
    clearInterval(timer)
    timer = null
  }
}

/** 处理鼠标离开事件：恢复轮播 */
const handleMouseLeave = () => {
  hover.value = -1
  if (!timer) {
    timer = setInterval(autoSwitch, 2000)
  }
}

/** 自动切换到下一个分类项 当到达最后一个分类项时，循环回到第一个 */
const autoSwitch = () => {
  if (selected.value + 1 > props.data.length - 1) {
    selected.value = 0
  } else {
    selected.value++
  }
}

/** 启动轮播 */
const startTimer = () => {
  if (timer) return
  timer = setInterval(autoSwitch, 2000)
}

onMounted(() => {
  startTimer()
})

onUnmounted(() => {
  if (timer) {
    clearInterval(timer)
    timer = null
  }
})
</script>
