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

const data = [
  { value: 1.2 },
  { value: 3.4 },
  { value: 3.7 },
  { value: 3.9 },
  { value: 5.2 },
  { value: 5.6 },
  { value: 6.1 },
  { value: 6.7 },
  { value: 7.1 },
  { value: 7.9 },
  { value: 8.2 },
  { value: 8.8 },
  { value: 2.3 },
  { value: 2.8 },
  { value: 4.1 },
  { value: 4.6 },
  { value: 4.9 },
  { value: 5.9 },
  { value: 6.3 },
  { value: 6.9 },
  { value: 7.4 },
  { value: 8.5 },
  { value: 9.1 },
  { value: 9.6 },
  { value: 1.8 },
  { value: 2.9 },
  { value: 3.1 },
  { value: 4.4 },
  { value: 5.1 },
  { value: 5.4 },
  { value: 6.6 },
  { value: 7.7 },
  { value: 8.1 },
  { value: 8.9 },
  { value: 9.4 },
  { value: 2.2 },
]


const payload = {
  plotClass: 'Histogram',
  options: {
    data,
    binField: 'value',
    binWidth: 4,
    tooltip: {
      showMarkers: false,
      position: 'top',
    },
    interactions: [
      {
        type: 'element-highlight',
      },
    ],
    /** range 为 x 轴代表字段，count 为 y 轴统计个数字段 */
    meta: {
      range: {
        min: 0,
        tickInterval: 2,
      },
      count: {
        max: 20,
        nice: true,
      },
    },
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
