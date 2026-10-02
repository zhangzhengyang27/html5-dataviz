<!--
  地区商家销售排行组件 (AreaMerchantRanking Component)
  功能：展示三个地区的商家销售排行数据，包含饼图、分类选择和滚动表格
  特点：
    - 展示三个地区的商家销售数据（自动轮播切换）
    - 每个地区包含饼图展示活跃用户占比
    - 包含分类选择器（商家、订单数、销售额）
    - 使用自动滚动表格展示商家排行榜
    - 深色背景设计，适合数据可视化大屏
  组件依赖：
    - AutoScrollTable: 自动滚动表格组件
    - CategorySelector: 分类选择组件
    - v-chart: ECharts 图表组件
  数据说明：
    - data: 地区数据数组，每个元素包含：
      - city: 城市名称
      - shop: 商家数据数组，每个商家包含 shop（商家名）、order（订单数）、sales（销售额）
-->
<template>
  <div class="w-full h-full bg-[rgb(55,55,55)] pr-5 box-border overflow-hidden">
    <!-- 标题 -->
    <div class="text-[36px] ml-5 pt-5 px-10 box-border">地区商家销售排行</div>

    <!-- 列表容器 -->
    <div class="flex w-full h-[563px] mt-5 px-5 box-border overflow-hidden gap-5">
      <div v-for="(item, index) in headerData" :key="index" class="flex-1 min-w-0">
        <div class="w-full h-full bg-[rgb(45,45,45)] overflow-hidden">
          <!-- 地区标题 -->
          <div class="text-[24px] p-2.5 px-5 box-border">{{ item.title }}</div>

          <!-- 分隔线 -->
          <div class="relative h-[30px] bg-[rgb(93,93,93)]">
            <div class="absolute top-[7.5px] right-[15px] w-[15px] h-[15px] bg-[rgb(50,50,50)]" />
          </div>

          <!-- 图表区域 -->
          <div class="relative w-full h-[200px] mt-5">
            <!-- 图标 -->
            <div class="absolute top-0 left-0 flex justify-center w-full h-full">
              <img :src="item.img" class="w-[42px] h-[42px] mt-[60px]" />
            </div>

            <!-- 饼图 -->
            <v-chart
              v-if="chartOptions[index]"
              class="w-full h-full"
              :option="chartOptions[index]"
            />
          </div>

          <!-- 分类选择器 -->
          <div class="mt-5">
            <CategorySelector
              :data="['商家', '订单数', '销售额']"
              :color="['rgb(178, 209, 126)', 'rgb(116, 166, 49)']"
            />
          </div>

          <!-- 滚动表格 -->
          <div class="mt-5 h-[210px]">
            <AutoScrollTable
              v-if="config[index]"
              :config="config[index]"
              class="w-full bg-[rgb(40,40,40)]"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, nextTick } from 'vue'
import AutoScrollTable from './AutoScrollTable.vue'
import CategorySelector from './CategorySelector.vue'

/**
 * 组件属性定义
 */
const props = defineProps({
  /**
   * 地区数据数组
   * @type {Array<Object>}
   * @property {string} city - 城市名称
   * @property {Array<Object>} shop - 商家数据数组，每个商家包含 shop（商家名）、order（订单数）、sales（销售额）
   */
  data: {
    type: Array,
    default: () => [],
  },
})

/** 当前数据索引 */
let currentIndex = 0

/** 头部数据（三个地区的标题和图标） */
const headerData = ref([])

/** 表格配置数组 */
const config = ref([])

/** 图表配置数组 */
const chartOptions = ref([])

/** 城市图标映射 - 使用本地图片 */
const cityImages = [
  '/images/business/city-icon-1.png',
  '/images/business/city-icon-2.png',
  '/images/business/city-icon-3.png',
]

/**
 * 创建饼图配置
 * @param {number} index - 地区索引，用于生成稳定的百分比
 * @returns {Object} ECharts 配置对象
 */
const createChartOption = (index) => {
  // 基于索引生成稳定的百分比（避免 Math.random 导致每次渲染结果不同）
  const data = []
  data[0] = ((index * 17 + 31) % 61) + 20 // 20% - 80%
  data[1] = 100 - data[0]

  return {
    color: ['rgb(210, 244, 148)', 'rgb(79, 79, 79)'],
    grid: {
      left: 0,
      top: 0,
      right: 0,
      bottom: 0,
    },
    title: {
      text: `${data[0]}%`,
      left: 'center',
      top: '60%',
      textStyle: {
        color: 'rgb(210, 244, 148)',
        fontSize: 18,
        align: 'center',
      },
    },
    series: [
      {
        name: '访问来源',
        type: 'pie',
        radius: ['70%', '90%'],
        avoidLabelOverlap: false,
        label: {
          show: false,
          position: 'center',
        },
        labelLine: {
          show: false,
        },
        data: [
          {
            value: data[0],
            name: '活跃用户',
          },
          {
            value: data[1],
            name: '非活跃用户',
          },
        ],
      },
    ],
  }
}

/**
 * 处理商家数据，生成表格配置
 * @param {Array<Object>} shopData - 商家数据数组
 * @returns {Object} 表格配置对象
 */
const processShopData = (shopData) => {
  const tableData = []
  const align = []

  for (let j = 0; j < shopData.length; j++) {
    tableData[j] = []
    align[j] = 'center'

    for (let k = 0; k < 3; k++) {
      let text = ''
      switch (k) {
        case 0:
          text = shopData[j].shop
          break
        case 1:
          text = shopData[j].order
          break
        case 2:
          text = shopData[j].sales
          break
        default:
          break
      }

      // 销售额列使用特殊颜色
      if (k === 2) {
        tableData[j].push(`<div style="color:rgb(178,209,126)">${text}</div>`)
      } else {
        tableData[j].push(`<div>${text}</div>`)
      }
    }
  }

  return {
    header: ['商家', '订单数', '销售额'],
    data: tableData,
    align,
    rowNum: 3,
    oddRowBGC: 'rgb(40, 40, 40)',
    evenRowBGC: 'rgb(55, 55, 55)',
    columnFontSize: 22,
    headerBGC: 'rgb(90, 90, 90)',
    headerHeight: 35,
    headerFontSize: 20,
    columnMarginTop: 10,
  }
}

/**
 * 更新数据
 */
const updateData = () => {
  if (!props.data || props.data.length === 0) {
    headerData.value = []
    config.value = []
    chartOptions.value = []
    return
  }

  // 获取当前要显示的三个地区数据
  const currentData = props.data.slice(currentIndex, currentIndex + 3)

  // 如果数据不足3个，从头开始补充
  if (currentData.length < 3) {
    const remaining = props.data.slice(0, 3 - currentData.length)
    currentData.push(...remaining)
  }

  // 更新头部数据
  headerData.value = currentData.map((item, index) => ({
    title: item.city,
    img: cityImages[index] || cityImages[0],
  }))

  // 生成表格配置
  const configArray = currentData.map((item) => {
    const shopData = item.shop || []
    if (shopData.length === 0) {
      // 如果没有商家数据，返回空配置
      return {
        header: ['商家', '订单数', '销售额'],
        data: [],
        align: [],
        rowNum: 3,
        oddRowBGC: 'rgb(40, 40, 40)',
        evenRowBGC: 'rgb(55, 55, 55)',
        columnFontSize: 22,
        headerBGC: 'rgb(90, 90, 90)',
        headerHeight: 35,
        headerFontSize: 20,
        columnMarginTop: 10,
      }
    }
    return processShopData(shopData)
  })
  config.value = configArray

  // 生成图表配置
  const optionsArray = currentData.map((_, index) => createChartOption(index))
  chartOptions.value = optionsArray
}

/**
 * 监听 data 变化，更新数据
 */
watch(
  () => props.data,
  () => {
    nextTick(() => {
      updateData()
    })
  },
  { immediate: true, deep: true }
)
</script>
