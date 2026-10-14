<template>
  <div class="demo-container">
    <div v-show="loading" class="chart-state">正在加载图表数据...</div>
    <div v-show="error" class="chart-state chart-state--error">{{ error }}</div>
    <div ref="chartRef" class="chart" />
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import * as G2Plot from '@antv/g2plot'

const chartRef = ref(null)
const loading = ref(true)
const error = ref('')
let chart = null

const width = 600
const height = 400
const size = 36
const data = [
  { x: '品类 1', low: 220, q1: 420, median: 560, q3: 680, high: 840, outliers: [140, 920, 130] },
  { x: '品类 2', low: 180, q1: 380, median: 520, q3: 640, high: 790, outliers: [110, 880] },
  { x: '品类 3', low: 260, q1: 450, median: 590, q3: 720, high: 880, outliers: [150, 950, 120] },
  { x: '品类 4', low: 200, q1: 400, median: 540, q3: 660, high: 820, outliers: [100, 900] },
  { x: '品类 5', low: 240, q1: 430, median: 575, q3: 700, high: 860, outliers: [135, 910] },
]
const payload = {
  plotClass: 'Box',
  options: {
    data: data,
    xField: 'x',
    yField: ['low', 'q1', 'median', 'q3', 'high'],
    meta: {
      low: {
        alias: '最低值',
      },
      q1: {
        alias: '下四分位数',
      },
      median: {
        alias: '最低值',
      },
      q3: {
        alias: '上四分位数',
      },
      high: {
        alias: '最高值',
      },
      outliers: {
        alias: '异常值',
      },
    },
    outliersField: 'outliers',
    tooltip: {
      fields: ['high', 'q3', 'median', 'q1', 'low', 'outliers'],
    },
    boxStyle: {
      stroke: '#545454',
      fill: '#1890FF',
      fillOpacity: 0.3,
    },
    animation: false,
  },
}

onMounted(() => {
  try {
    const PlotClass = G2Plot[payload.plotClass]
    if (!PlotClass) {
      throw new Error('未知的 G2Plot 图表类型: ' + payload.plotClass)
    }
    chart = new PlotClass(chartRef.value, payload.options)
    chart.render()
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    error.value = msg
    console.error('[AntV example error]', msg, e)
  } finally {
    loading.value = false
  }
})

onBeforeUnmount(() => {
  if (chart) chart.destroy()
})
</script>

<style scoped>
.demo-container {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 280px;
  border-radius: inherit;
  overflow: hidden;
}

.chart {
  width: 100%;
  height: 100%;
  min-height: 360px;
}

.chart-state {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(255, 255, 255, 0.7);
  font-size: 14px;
  z-index: 2;
}

.chart-state--error {
  color: #ff6b6b;
}
</style>
