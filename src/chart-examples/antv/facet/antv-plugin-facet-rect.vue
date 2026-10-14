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
  { cut: 'Ideal', clarity: 'IF', x: 0.3, y: 950, type: 'IF' },
  { cut: 'Ideal', clarity: 'VVS1', x: 0.4, y: 1150, type: 'VVS1' },
  { cut: 'Ideal', clarity: 'VS1', x: 0.5, y: 1400, type: 'VS1' },
  { cut: 'Premium', clarity: 'IF', x: 0.35, y: 1050, type: 'IF' },
  { cut: 'Premium', clarity: 'VVS1', x: 0.45, y: 1250, type: 'VVS1' },
  { cut: 'Premium', clarity: 'VS1', x: 0.55, y: 1500, type: 'VS1' },
  { cut: 'Very Good', clarity: 'IF', x: 0.32, y: 900, type: 'IF' },
  { cut: 'Very Good', clarity: 'VVS1', x: 0.42, y: 1100, type: 'VVS1' },
  { cut: 'Very Good', clarity: 'VS1', x: 0.52, y: 1350, type: 'VS1' },
  { cut: 'Good', clarity: 'IF', x: 0.38, y: 850, type: 'IF' },
  { cut: 'Good', clarity: 'VVS1', x: 0.48, y: 1000, type: 'VVS1' },
  { cut: 'Good', clarity: 'VS1', x: 0.58, y: 1300, type: 'VS1' },
]
const payload = {
  plotClass: 'Facet',
  options: {
    type: 'rect',
    fields: ['cut', 'clarity'],
    cols: 3, // 超过3个换行
    padding: [0, 10, 10],
    appendPadding: 30,
    data,
    axes: {},
    meta: {
      carat: {
        sync: true,
      },
      price: {
        sync: true,
      },
      cut: {
        // 设置 sync 同步之后，可以按照 'cut' 进行颜色映射分类
        sync: true,
      },
    },
    eachView: (view, f) => {
      return {
        type: 'scatter',
        options: {
          data: f.data,
          xField: 'x',
          seriesField: 'type',
          yField: 'y',
          colorField: 'type',
          shape: 'circle',
          pointStyle: { fillOpacity: 0.3, stroke: null },
        },
      }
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
