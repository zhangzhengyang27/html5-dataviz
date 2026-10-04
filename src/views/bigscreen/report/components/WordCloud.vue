<template>
  <div class="w-full h-full">
    <v-chart v-if="hasData" class="w-full h-full" :option="option" autoresize />
  </div>
</template>

<!--
  词云图组件
  功能：以词云的形式展示热门搜索关键词
  词的大小反映搜索频次，支持鼠标悬停交互
-->
<script setup>
import { computed } from 'vue'
import * as echarts from 'echarts'
import CustomWordCloud from '@echarts-x/custom-word-cloud'
import { useReportStore } from '@/stores/reportStore'

// custom-word-cloud 的 ESM 入口需手动注册，否则 renderItem: 'wordCloud' 不存在
echarts.use(CustomWordCloud)

const reportStore = useReportStore()

// ==================== 词云配置常量 ====================
/**
 * 词云图基础配置
 * 包含形状、位置、大小范围、旋转角度等
 */
const WORD_CLOUD_CONFIG = {
  shape: 'circle',
  position: {
    left: 'center',
    top: 'center',
    width: '100%',
    height: '100%',
  },
  sizeRange: [12, 60],
  rotationRange: [-90, 90],
  rotationStep: 45,
  gridSize: 8,
  drawOutOfBound: false,
  columns: ['name', 'value'],
}

/**
 * 词云颜色配置
 * 用于设置不同词汇的颜色
 */
const WORD_COLORS = [
  'rgba(97,216,0,.7)',
  'rgba(204,178,26,.7)',
  'rgba(245,166,35,.7)',
  'rgba(156,13,113,.7)',
]

/**
 * 转换词云数据格式
 * 将原始数据转换为 ECharts 词云图所需的格式
 * @param {Array} wordCloudData - 原始词云数据，包含 word 和 count
 * @returns {Array} 转换后的数据，格式为 [{ name, value }]
 */
const transformWordCloudData = (wordCloudData) => {
  if (!wordCloudData?.length) return []
  return wordCloudData.map((item) => [item.word || '', item.count || 0])
}

// ==================== 计算属性 ====================
/**
 * 词云数据 - 来自 store
 */
const wordCloud = computed(() => reportStore.wordCloudData || [])

// ==================== 词云配置 ====================
/**
 * 转换后的词云数据
 */
const transformedWordCloudData = computed(() => {
  return transformWordCloudData(wordCloud.value)
})

/**
 * ECharts 词云图配置
 * 使用计算属性确保配置对象稳定更新
 */
const option = computed(() => ({
  series: [
    {
      type: 'custom',
      coordinateSystem: 'none',
      renderItem: 'wordCloud',
      data: transformedWordCloudData.value,
      itemPayload: {
        shape: WORD_CLOUD_CONFIG.shape,
        left: WORD_CLOUD_CONFIG.position.left,
        top: WORD_CLOUD_CONFIG.position.top,
        width: WORD_CLOUD_CONFIG.position.width,
        height: WORD_CLOUD_CONFIG.position.height,
        right: null,
        bottom: null,
        sizeRange: WORD_CLOUD_CONFIG.sizeRange,
        rotationRange: WORD_CLOUD_CONFIG.rotationRange,
        rotationStep: WORD_CLOUD_CONFIG.rotationStep,
        gridSize: WORD_CLOUD_CONFIG.gridSize,
        drawOutOfBound: WORD_CLOUD_CONFIG.drawOutOfBound,
        textStyle: {
          color: WORD_COLORS,
        },
        emphasis: {
          textStyle: {
            shadowBlur: 10,
            shadowColor: '#333',
          },
        },
      },
    },
  ],
}))

/**
 * 判断是否有数据
 * 用于条件渲染，只有在有数据时才显示图表
 */
const hasData = computed(() => {
  return transformedWordCloudData.value?.length > 0
})
</script>
