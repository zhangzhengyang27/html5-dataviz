<!--
  实时订单趋势图组件 (OrderTrendChart Component)
  功能：展示实时订单趋势的折线图，包含订单总数和周同比增长率统计
  特点：
    - 显示实时订单总数（使用数字动画效果）
    - 显示周同比增长率（百分比形式）
    - 使用折线图展示订单趋势变化
    - 支持数据缩放和拖拽操作
    - 深色背景设计，适合数据可视化大屏
-->
<template>
  <div class="flex w-full h-full">
    <!-- 左侧统计信息 -->
    <div
      class="flex flex-col justify-center items-start flex-[0_0_320px] w-[320px] pl-10 box-border"
    >
      <!-- 主标题 -->
      <div class="text-[32px]">实时订单趋势图</div>

      <!-- 副标题 -->
      <div class="text-[16px] tracking-[1px] mt-2.5">Number Of Real-time Orders</div>

      <!-- 订单总数 -->
      <div class="font-[DIN] text-[68px] font-extrabold tracking-[2px] py-2.5">
        <CountTo :start-val="startVal" :end-val="endVal" :duration="1000" separator="," autoplay />
      </div>

      <!-- 周同比增长率标题 -->
      <div class="text-[18px] text-white leading-9">周同比增长率</div>

      <!-- 增长率数值 -->
      <div class="text-[28px] font-[DIN] tracking-[2px]">
        <span class="text-[rgb(197,251,121)] font-extrabold">
          <CountTo
            :start-val="startPercent"
            :end-val="percent"
            :duration="1000"
            :decimals="2"
            suffix="%"
          />
        </span>
      </div>
    </div>

    <!-- 右侧图表区域 -->
    <div class="flex-1">
      <v-chart v-if="options" class="w-full h-full" :option="options" />
    </div>
  </div>
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import { graphic } from 'echarts/core'
import CountTo from '@/components/datav/DatavCountTo.vue'

/** KPI 目标值 */
const KPI = 999999

const props = defineProps({
  /**
   * 订单数据对象
   * @type {Object}
   * @property {Array<string>} date - X 轴日期数据数组
   * @property {Array<number>} data - Y 轴订单数量数据数组
   */
  data: {
    type: Object,
    default: () => ({
      date: [],
      data: [],
    }),
  },
})

/** 订单总数的起始值（用于动画） */
const startVal = ref(0)

/** 订单总数的结束值 */
const endVal = ref(23242)

/** 增长率的起始值（用于动画） */
const startPercent = ref(0)

/** 增长率百分比 */
const percent = computed(() => (endVal.value / KPI) * 100)

/** ECharts 图表配置 */
const options = ref(null)

/** 创建图表配置 */
const createOption = () => {
  return {
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: props.data.date || [],
      axisLine: {
        lineStyle: {
          color: 'rgba(200, 200, 200)',
        },
      },
      axisLabel: {
        fontSize: 16,
      },
    },
    yAxis: {
      type: 'value',
      splitLine: {
        lineStyle: {
          color: 'rgb(50, 50, 50)',
        },
      },
      axisLine: {
        lineStyle: {
          color: 'rgba(200, 200, 200)',
        },
      },
      axisLabel: {
        fontSize: 16,
      },
    },
    dataZoom: [
      {
        type: 'inside',
        start: 0,
        end: 100,
      },
      {
        start: 0,
        end: 100,
        handleIcon:
          'M 0.0525 0.5656 L 0.0525 0 L -0.0583 0 L -0.0583 0.5656 L -0.2449 0.5656 L -0.2449 1.4344 L -0.0525 1.4344 L -0.0525 2 L 0.0525 2 L 0.0525 1.4344 L 0.2449 1.4344 L 0.2449 0.5656 L 0.0525 0.5656 Z M 0.1399 1.1953 L -0.1458 1.1953 L -0.1458 1.1137 L 0.1399 1.1137 L 0.1399 1.1953 Z M 0.1399 0.8863 L -0.1458 0.8863 L -0.1458 0.8047 L 0.1399 0.8047 L 0.1399 0.8863 Z',
        handleSize: '100%',
        handleStyle: {
          color: '#a7b7cc',
        },
        textStyle: {
          color: 'rgb(200, 200, 200)',
        },
        fillerColor: 'rgba(120,126,134,.3)',
        dataBackground: {
          lineStyle: {
            color: 'grey',
          },
          areaStyle: {
            color: 'gray',
          },
        },
        borderColor: 'rgb(200, 200, 200)',
      },
    ],
    series: [
      {
        name: '模拟数据',
        type: 'line',
        smooth: true,
        symbol: 'none',
        sampling: 'average',
        itemStyle: {
          color: new graphic.LinearGradient(0, 0, 0, 1, [
            {
              offset: 0,
              color: '#C2C90B',
            },
            {
              offset: 0.5,
              color: '#A1DC14',
            },
            {
              offset: 1,
              color: 'rgb(188, 222, 129)',
            },
          ]),
        },
        data: props.data.data || [],
      },
    ],
    grid: {
      top: 40,
      bottom: 80,
      right: 40,
      left: 80,
    },
  }
}

/** 监听 data 变化，更新图表配置 */
watch(
  () => props.data,
  (newData) => {
    if (newData && newData.date && newData.data) {
      options.value = createOption()

      // 更新订单总数（使用数组最后一个值）
      if (newData.data.length > 0) {
        const oldVal = endVal.value
        endVal.value = newData.data[newData.data.length - 1]
        startVal.value = oldVal
      }

      // 更新增长率起始值
      startPercent.value = percent.value
    }
  },
  { immediate: true, deep: true }
)
</script>
