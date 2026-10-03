<!--
  骑手概况统计组件 (TotalRider Component)
  功能：展示外卖骑手概况的折线图统计卡片
  特点：
    - 使用 ECharts 折线图展示骑手数据
    - 支持订单数据和比率数据两种视图切换
    - 每 5 秒自动切换视图
    - 深色背景设计，适合数据可视化大屏
-->
<template>
  <div class="w-full h-full bg-[rgb(43,44,46)]">
    <!-- 标题区域 -->
    <div class="py-5 px-10 pt-5 pb-0 box-border">
      <div class="text-[32px]">外卖骑手概况</div>
    </div>

    <!-- 图表区域 -->
    <div id="average-age-chart2" class="w-full h-[270px]">
      <v-chart v-if="options" class="w-full h-full" :option="options" />
    </div>
  </div>
</template>

<script setup>
import { watch, onUnmounted, ref } from 'vue'

/** 图表颜色配置 用于设置折线图的颜色 */
const CHART_COLORS = ['rgb(209,248,139)', 'rgb(115,201,245)', 'rgb(124,136,146)']

const props = defineProps({
  /**
   * 骑手数据对象
   * @type {Object}
   * @property {Array} axisX - X 轴数据（时间/类别数组）
   * @property {Object} orderData - 订单数据对象，包含 legend1、legend2、data1、data2
   * @property {Object} rateData - 比率数据对象，包含 legend1、legend2、data1、data2
   */
  data: {
    type: Object,
    default: () => ({
      axisX: [],
      orderData: {
        legend1: '',
        legend2: '',
        data1: [],
        data2: [],
      },
      rateData: {
        legend1: '',
        legend2: '',
        data1: [],
        data2: [],
      },
    }),
  },
})

/** 定时器 ID */
let task = null

/** 当前图表类型（0: 订单数据，1: 比率数据） */
let currentChart = 0

/** ECharts 图表配置 */
const options = ref(null)

/** 更新图表配置 根据 currentChart 切换显示订单数据或比率数据 */
const update = () => {
  const createOption = () => {
    const { axisX, orderData, rateData } = props.data
    const axisData = axisX

    // 根据当前图表类型选择数据源
    const [legendData, data1, data2] =
      currentChart === 0
        ? [[orderData.legend1, orderData.legend2], orderData.data1, orderData.data2]
        : [[rateData.legend1, rateData.legend2], rateData.data1, rateData.data2]

    return {
      color: CHART_COLORS,
      tooltip: {
        trigger: 'none',
        axisPointer: {
          type: 'cross',
        },
      },
      legend: {
        top: 20,
        right: 40,
        icon: 'rectangle',
        textStyle: {
          fontSize: 16,
          color: CHART_COLORS[2],
        },
        data: legendData,
        // 防止图例与折线图重叠
        itemGap: 15,
      },
      grid: {
        top: 90, // 增加 top 值，为图例留出更多空间，避免重叠
        bottom: 30,
        left: 80,
        right: 40,
      },
      xAxis: [
        {
          type: 'category',
          axisTick: { show: false },
          axisLine: {
            onZero: false,
            lineStyle: {
              color: CHART_COLORS[2],
            },
          },
          axisLabel: {
            fontSize: 16,
          },
          data: axisData,
        },
        {
          type: 'category',
          axisTick: { show: false },
          axisLine: { show: false },
        },
      ],
      yAxis: [
        {
          type: 'value',
          axisTick: { show: false },
          axisLine: {
            onZero: false,
            lineStyle: {
              color: CHART_COLORS[2],
            },
          },
          axisLabel: {
            fontSize: 16,
          },
          splitLine: {
            lineStyle: {
              type: 'dotted',
            },
          },
        },
      ],
      series: [
        {
          name: legendData[0],
          type: 'line',
          xAxisIndex: 1,
          smooth: true,
          lineStyle: {
            width: 2,
          },
          symbol: 'none',
          data: data1,
        },
        {
          name: legendData[1],
          type: 'line',
          smooth: true,
          lineStyle: {
            width: 2,
          },
          symbol: 'none',
          data: data2,
        },
      ],
    }
  }

  options.value = createOption()

  // 切换图表类型
  currentChart = currentChart === 0 ? 1 : 0
}

/** 清理定时器 */
const clearTask = () => {
  if (task) {
    clearInterval(task)
    task = null
  }
}

/** 监听 data 变化，更新图表并启动定时器 */
watch(
  () => props.data,
  () => {
    clearTask()
    update()
    // 每 5 秒切换一次视图
    task = setInterval(() => {
      update()
    }, 5000)
  },
  { deep: true, immediate: true }
)

onUnmounted(() => {
  clearTask()
})
</script>
