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
  { x: '一月', y: 38, type: '一类' },
  { x: '二月', y: 52, type: '一类' },
  { x: '三月', y: 61, type: '一类' },
  { x: '四月', y: 45, type: '一类' },
  { x: '五月', y: 48, type: '一类' },
  { x: '六月', y: 38, type: '一类' },
  { x: '一月', y: 20, type: '二类' },
  { x: '二月', y: 32, type: '二类' },
  { x: '三月', y: 41, type: '二类' },
  { x: '四月', y: 25, type: '二类' },
  { x: '五月', y: 28, type: '二类' },
  { x: '六月', y: 18, type: '二类' },
]
const payload = {
  plotClass: 'Funnel',
  options: {
    data: data,
    xField: 'x',
    seriesField: 'type',
    yField: 'y',
    legend: false,
    conversionTag: false,
    interactions: [
      {
        type: 'element-active',
      },
    ],
    tooltip: {
      follow: true,
      enterable: true,
      offset: 5,
      customContent: (value, items) => {
        if (!items || items.length <= 0) return
        const { data: itemData } = items[0]

        return (
          `<div class='container'>` +
          `<div class='box' style='border-right: 1px solid #c2c2c2'>` +
          `<div class='title'>转化</div>` +
          `<div class='tooltip-item'><span>转化人数</span><span>${itemData.conversionUV}</span></div>` +
          `<div class='tooltip-item'><span>转化率</span><span>${(
            (itemData.conversionUV / itemData.uv) *
            100
          ).toFixed(0)}%</span></div>` +
          `<a class='link'>查看转化详情</a>` +
          `</div>` +
          `<div class='box'>` +
          `<div class='title'>未转化</div>` +
          `<div class='tooltip-item'><span>未转化人数</span><span>${itemData.uv - itemData.conversionUV}</span></div>` +
          `<div class='tooltip-item'><span>未转化率</span><span>${(
            (1 - itemData.conversionUV / itemData.uv) *
            100
          ).toFixed(0)}%</span></div>` +
          `<a class='link'>查看未转化详情</a>` +
          `</div>` +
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
