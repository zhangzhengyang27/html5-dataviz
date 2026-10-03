<!--
  热卖品类统计组件 (HotCategory Component)
  功能：展示当前热卖品类的柱状图统计卡片
  特点：
    - 使用 ECharts 堆叠柱状图展示品类数据
    - 支持两种数据视图切换（data1 和 data2）
    - 显示最后更新时间
    - 深色背景设计，适合数据可视化大屏

  数据说明：
    - data: 品类数据对象，包含：
      - data1: 第一组数据对象，包含 axisX（X 轴数据）、data1（第一条数据）、data2（第二条数据）
      - data2: 第二组数据对象，包含 axisX（X 轴数据）、data1（第一条数据）、data2（第二条数据）
-->
<template>
  <div class="w-full h-full bg-[rgb(43,44,46)] px-10 py-5 box-border">
    <!-- 标题区域 -->
    <div class="flex">
      <!-- 左侧标题 -->
      <div>
        <div class="text-[32px]">当前热卖品类</div>
        <div class="text-[16px] mt-2.5">Hot Categories</div>
      </div>

      <!-- 右侧更新时间 -->
      <div class="flex-1 text-right">
        <div class="text-[16px] mt-2.5">最后更新时间：{{ date }} {{ time }}</div>
      </div>
    </div>

    <!-- 图表区域 -->
    <div id="average-age-chart3" class="h-[241px]">
      <v-chart v-if="options" class="w-full h-full" :option="options" />
    </div>
  </div>
</template>

<script setup>
import { watch, onMounted, ref } from 'vue'
import { useDateTime } from '@/composables/useDateTime'

/**
 * 组件属性定义
 */
const props = defineProps({
  /**
   * 品类数据对象
   * @type {Object}
   * @property {Object} data1 - 第一组数据对象，包含 axisX、data1、data2
   * @property {Object} data2 - 第二组数据对象，包含 axisX、data1、data2
   */
  data: {
    type: Object,
    default: () => ({
      data1: {
        axisX: [],
        data1: [],
        data2: [],
      },
      data2: {
        axisX: [],
        data1: [],
        data2: [],
      },
    }),
  },
})

/** 当前图表类型（0: data1，1: data2） */
let currentChart = 0

/** ECharts 图表配置 */
const options = ref(null)

/** 使用日期时间 Hook */
const { date, time } = useDateTime()

/**
 * 更新图表配置
 * 根据 currentChart 切换显示 data1 或 data2
 */
const update = () => {
  const createOption = () => {
    const sourceData = []
    const { data1, data2 } = props.data

    // 根据当前图表类型选择数据源
    if (currentChart === 0) {
      data1.axisX?.forEach((axis, index) => {
        sourceData.push([axis, data1.data1?.[index] ?? 0, data1.data2?.[index] ?? 0])
      })
    } else {
      data2.axisX?.forEach((axis, index) => {
        sourceData.push([axis, data2.data1?.[index] ?? 0, data2.data2?.[index] ?? 0])
      })
    }

    const source = [['指标', '国内', '海外'], ...sourceData]

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'shadow',
        },
      },
      color: ['rgb(209,248,138)', 'rgba(65,65,65,.5)'],
      grid: {
        left: 20,
        right: 0,
        bottom: 30,
        top: 40,
      },
      dataset: {
        source,
      },
      yAxis: {
        type: 'value',
        splitLine: {
          lineStyle: {
            type: 'dotted',
          },
        },
        axisLine: {
          onZero: false,
          lineStyle: {
            color: 'rgb(124,136,146)',
          },
        },
        axisLabel: {
          color: 'rgb(98,105,113)',
          fontSize: 16,
        },
        axisTick: { show: false },
      },
      xAxis: {
        type: 'category',
        splitLine: { show: false },
        axisTick: { show: false },
        axisLabel: {
          color: 'rgb(98,105,113)',
          fontSize: 16,
        },
        axisLine: {
          onZero: false,
          lineStyle: {
            color: 'rgb(124,136,146)',
          },
        },
      },
      series: [
        {
          type: 'bar',
          stack: 'total',
          barWidth: 40,
        },
        {
          type: 'bar',
          stack: 'total',
        },
      ],
    }
  }

  options.value = createOption()

  // 切换图表类型
  currentChart = currentChart === 0 ? 1 : 0
}

/**
 * 监听 data 变化，更新图表
 */
watch(
  () => props.data,
  () => {
    update()
  },
  { deep: true }
)

/**
 * 组件挂载时初始化
 */
onMounted(() => {
  update()
})
</script>
