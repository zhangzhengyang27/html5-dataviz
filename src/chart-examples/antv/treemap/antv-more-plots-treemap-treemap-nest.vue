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
    { name: '品类 A', children: [
      { name: '子类 A1', value: 20 },
      { name: '子类 A2', value: 15 },
      { name: '子类 A3', value: 10 },
    ]},
    { name: '品类 B', children: [
      { name: '子类 B1', value: 12 },
      { name: '子类 B2', value: 9 },
    ]},
    { name: '品类 C', children: [
      { name: '子类 C1', value: 18 },
      { name: '子类 C2', value: 8 },
    ]},
  ],
}
const payload = {
  plotClass: 'Treemap',
  options: {
    data,
    colorField: 'type',
    // 为矩形树图增加缩放,拖拽交互
    interactions: [
      {
        type: 'view-zoom',
      },
      {
        type: 'drag-move',
      },
    ],
    tooltip: {
      follow: true,
      enterable: true,
      offset: 5,
      customContent: (value, items) => {
        if (!items || items.length <= 0) return
        const { data: itemData } = items[0]
        const parent = itemData.path[1]
        const root = itemData.path[itemData.path.length - 1]
        return (
          `<div class='container'>` +
          `<div class='title'>${itemData.name}</div>` +
          `<div class='tooltip-item'><span>销量</span><span>${itemData.value}</span></div>` +
          `<div class='tooltip-item'><span>品牌</span><span>${itemData.brand}</span></div>` +
          `<div class='tooltip-item'><span>品牌占比</span><span>${(
            (itemData.value / parent.value) *
            100
          ).toFixed(2)}%</span></div>` +
          `<div class='tooltip-item'><span>市场占比</span><span>${(
            (itemData.value / root.value) *
            100
          ).toFixed(2)}%</span></div>` +
          `</div>`
        )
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
