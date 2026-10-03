<!--
  设备总数统计组件 (TotalDevice Component)
  功能：展示外卖登录设备总数和分布的可视化统计卡片
  特点：
    - 显示设备总数（使用数字动画效果）
    - 使用 ECharts 玫瑰图展示设备分布
    - 显示各设备类型的数值和标签
    - 深色背景设计，适合数据可视化大屏
-->
<template>
  <div class="flex w-full h-full bg-[rgb(43,44,46)]">
    <!-- 左侧图表区域 -->
    <div class="w-[30%] h-full">
      <v-chart v-if="options" class="w-full h-full" :option="options" />
    </div>

    <!-- 右侧内容区域 -->
    <div class="flex-1 flex flex-col justify-between py-10 pr-2.5 pl-0">
      <!-- 标题区域 -->
      <div class="flex items-center">
        <!-- 左侧标题 -->
        <div>
          <div class="text-[32px]">外卖登录设备</div>
          <div class="text-[16px] mt-2.5">Distribution of Internet devices</div>
        </div>

        <!-- 右侧设备总数 -->
        <div class="flex-1 ml-10 font-bold">
          <div class="font-[DIN] text-[56px]">
            <CountTo :startVal="startNum" :endVal="num" :duration="1000" />
            <span class="text-[20px]">台</span>
          </div>
        </div>
      </div>

      <!-- 数据列表 -->
      <div class="flex">
        <div
          v-for="(item, index) in refData"
          :key="index"
          class="flex-1 flex flex-col items-center justify-center text-[30px] font-extrabold"
        >
          <!-- 数值 -->
          <div class="w-full">
            <CountTo :startVal="item.startValue" :endVal="item.value" :duration="1000" />
          </div>

          <!-- 标签 -->
          <div class="flex items-center w-full mt-1.5">
            <div class="w-2.5 h-2.5 rounded-full" :style="{ background: item.color }" />
            <div class="text-[16px] ml-2.5">{{ item.name }}</div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted } from 'vue'
import CountTo from '@/components/datav/DatavCountTo.vue'

/** 饼图颜色配置 用于设置不同设备类型的颜色 */
const CHART_COLORS = ['rgb(176,207,120)', 'rgb(157,195,91)', 'rgb(131,167,72)']

const props = defineProps({
  /**
   * 设备数据对象
   * @type {Object}
   * @property {Array} devices - 设备数组，每个元素包含 key（设备名称）和 value（数值）
   * @property {number} totalDevices - 设备总数
   */
  data: {
    type: Object,
    default: () => ({
      devices: [],
      totalDevices: 0,
    }),
  },
})

/** 处理后的数据数组（用于显示和动画） */
const refData = ref([])

/** 设备总数 */
const num = ref(0)

/** 设备总数的起始值（用于动画） */
const startNum = ref(0)

/** ECharts 图表配置 */
const options = ref(null)

/** 更新图表配置 创建玫瑰图（南丁格尔图）配置 */
const updateChart = () => {
  const createOption = () => {
    return {
      series: [
        {
          name: '设备总数',
          type: 'pie',
          data: refData.value,
          roseType: 'radius',
          label: {
            show: false,
          },
          emphasis: {
            // 设置图形鼠标移上的交互
            itemStyle: {
              color: 'rgb(140,251,182)',
            },
          },
          radius: '70%', // 设置玫瑰图半径
          clockwise: true, // 设置图形从大到小顺时针显示
          color: CHART_COLORS, // 设置图形颜色
          selectedMode: 'multiple', // 设置点击动画，多个
          selectedOffset: 10, // 设置点击动画图形位移
        },
      ],
    }
  }
  options.value = createOption()
}

/** 更新数据 处理 props.data 并更新图表和数据列表 */
const updateData = () => {
  if (refData.value.length > 0) {
    // 如果已有数据，使用旧值作为动画起始值
    refData.value = props.data.devices.map((item, index) => ({
      startValue: refData.value[index]?.value ?? 0,
      value: item.value,
      name: item.key,
      color: CHART_COLORS[index % CHART_COLORS.length],
    }))
  } else {
    // 首次加载，使用 0 作为起始值
    refData.value = props.data.devices.map((item, index) => ({
      startValue: 0,
      value: item.value,
      name: item.key,
      color: CHART_COLORS[index % CHART_COLORS.length],
    }))
  }

  // 更新设备总数
  startNum.value = num.value
  num.value = +props.data.totalDevices

  // 更新图表
  updateChart()
}

/** 监听 data 变化，更新数据和图表 */
watch(
  () => props.data,
  () => {
    updateData()
  },
  { deep: true }
)

onMounted(() => {
  updateData()
})
</script>
