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

const DATA = [
  { source: 'A', target: 'B', value: 30 },
  { source: 'B', target: 'C', value: 20 },
  { source: 'A', target: 'C', value: 10 },
  { source: 'C', target: 'D', value: 15 },
  { source: 'B', target: 'D', value: 8 },
]
const data = [

    { source: '一次能源', target: '电力', value: 32.3 },
    { source: '一次能源', target: '供热', value: 12.5 },
    { source: '一次能源', target: '交通', value: 8.2 },
    { source: '一次能源', target: '工业', value: 21.4 },
    { source: '一次能源', target: '其他', value: 6.1 },
    { source: '电力', target: '照明', value: 9.4 },
    { source: '电力', target: '制造', value: 14.2 },
    { source: '电力', target: '其他', value: 8.7 },
  
]
const payload = {
  plotClass: 'Sankey',
  options: {
    data: DATA,
    sourceField: 'source1',
    targetField: 'target',
    weightField: 'value',
    nodeWidthRatio: 0.018,
    nodePaddingRatio: 0.03,
    nodeState: {
      active: {
        style: {
          linewidth: 1.5,
        },
      },
    },
    tooltip: { showTitle: true },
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
