<!--
  平均年龄统计组件 (AverageAge Component)
  功能：展示外卖用户年龄分布和平均年龄的可视化统计卡片
  特点：
    - 显示平均年龄（使用数字动画效果）
    - 使用 ECharts 横向堆叠柱状图展示年龄分布
    - 显示各年龄段的数值和标签
    - 深色背景设计，适合数据可视化大屏
-->
<template>
  <div class="w-full h-full bg-[rgb(43,44,46)] px-10 py-5 box-border">
    <!-- 标题区域 -->
    <div class="flex items-center">
      <!-- 左侧标题 -->
      <div>
        <div class="text-[32px]">外卖用户年龄分布&平均年龄</div>
        <div class="text-[16px] mt-2.5">Distribution of Age</div>
      </div>

      <!-- 右侧平均年龄 -->
      <div class="flex-1 ml-10 font-bold">
        <div class="font-[DIN] text-[68px]">
          <CountTo :startVal="startAge" :endVal="avgAge" :duration="1000" :decimals="2" />
          <span class="text-[20px]">岁</span>
        </div>
      </div>
    </div>

    <!-- 图表区域 -->
    <div id="average-age-chart" class="h-[120px]">
      <v-chart v-if="options" class="w-full h-full" :option="options" />
    </div>

    <!-- 数据列表 -->
    <div class="flex">
      <div
        v-for="(item, index) in data"
        :key="index"
        class="flex-1 flex flex-col items-center justify-center text-[30px] font-extrabold"
      >
        <!-- 数值 -->
        <div class="flex items-center justify-center w-full">
          <CountTo :startVal="item.startValue" :endVal="item.value" :duration="1000" />
        </div>

        <!-- 标签 -->
        <div class="flex items-center justify-center w-full mt-1.5">
          <div class="w-2.5 h-2.5 rounded-full" :style="{ background: item.color }" />
          <div class="text-[16px] ml-2.5">{{ item.axis }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue'
import CountTo from '@/components/datav/DatavCountTo.vue'

const props = defineProps({
  /**
   * 年龄分布数据数组
   * @type {Array}
   * @property {number} value - 数值
   * @property {string} color - 颜色（如 'rgb(116,166,49)'）
   * @property {string} axis - 标签文本
   * @property {number} startValue - 动画起始值
   */
  data: {
    type: Array,
    default: () => [],
  },
  /**
   * 平均年龄
   * @type {number}
   */
  avgAge: {
    type: Number,
    default: 0,
  },
})

/** 平均年龄的起始值（用于动画） */
const startAge = ref(0)

/** ECharts 图表配置 */
const options = ref(null)

/** 更新图表配置 使用 ECharts 的 dataset 特性，构建横向堆叠柱状图 */
const updateChart = () => {
  const chartData = ['指标']
  const colors = []
  const axisLabels = ['指标']

  // 遍历数据，构建图表所需的数据格式
  props.data.forEach((item) => {
    chartData.push(+item.value)
    colors.push(item.color)
    axisLabels.push(item.axis)
  })

  options.value = {
    // 使用 ECharts 的 dataset 特性给图表赋值
    tooltip: {
      textStyle: {
        fontSize: 28,
      },
      padding: 10,
    },
    color: colors,
    grid: {
      left: 40,
      right: 40,
      top: 0,
    },
    dataset: {
      source: [axisLabels, chartData],
    },
    xAxis: {
      type: 'value',
      splitLine: {
        show: false,
      },
      axisTick: {
        show: false,
      },
      axisLabel: {
        color: 'rgb(98,105,113)',
        fontSize: 18,
      },
      axisLine: {
        lineStyle: {
          color: 'rgb(50,51,53)',
          width: 3,
        },
      },
    },
    yAxis: {
      type: 'category',
      show: false,
    },
    series: [
      {
        type: 'bar',
        stack: 'total',
        barWidth: 15,
      },
      {
        type: 'bar',
        stack: 'total',
      },
      {
        type: 'bar',
        stack: 'total',
      },
      {
        type: 'bar',
        stack: 'total',
      },
    ],
  }
}

/** 监听 avgAge 变化，更新动画起始值 当数值变化时，使用旧值作为动画起始值，实现平滑过渡 */
watch(
  () => props.avgAge,
  (newVal, oldVal) => {
    startAge.value = oldVal ?? 0
  }
)

/** 监听 data 变化，更新图表配置 */
watch(
  () => props.data,
  () => {
    updateChart()
  },
  { deep: true }
)

/** 组件挂载时初始化图表 */
onMounted(() => {
  updateChart()
})
</script>
