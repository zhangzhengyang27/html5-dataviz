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

const data = {
  name: 'root',
  children: [
    { name: '前端', children: [
      { name: '框架', value: 40 },
      { name: '工程化', value: 25 },
      { name: '动画', value: 18 },
    ]},
    { name: '可视化', children: [
      { name: '2D', value: 30 },
      { name: '3D', value: 22 },
      { name: '地图', value: 15 },
    ]},
    { name: '数据', children: [
      { name: '清洗', value: 12 },
      { name: '建模', value: 20 },
    ]},
  ],
}
const payload = {
  plotClass: 'CirclePacking',
  options: {
    autoFit: true,
    padding: 0,
    data,
    sizeField: 'r',
    // 自定义颜色
    colorField: 'type',
    color: 'rgb(252, 253, 191)-rgb(231, 82, 99)-rgb(183, 55, 121)',
    // 自定义样式
    pointStyle: {
      stroke: 'rgb(183, 55, 121)',
      lineWidth: 0.5,
    },
    label: false,
    legend: false,
    drilldown: {
      enabled: true,
      breadCrumb: {
        position: 'top-left',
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
