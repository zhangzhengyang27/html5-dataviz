<template>
  <div class="demo-container">
    <div ref="chartRef" class="chart" />
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import * as G2Plot from '@antv/g2plot'

const chartRef = ref(null)
let chart = null

const payload = (() => {
    const sum = 100;
    const toPercent = (n) => `${Math.round(n * 100)}%`;
    const data = [
      { sets: ['A'], label: '前端', size: 40 },
      { sets: ['B'], label: '设计', size: 35 },
      { sets: ['C'], label: '产品', size: 30 },
      { sets: ['A', 'B'], size: 12 },
      { sets: ['A', 'C'], size: 10 },
      { sets: ['B', 'C'], size: 8 },
      { sets: ['A', 'B', 'C'], size: 4 },
    ];
    return { plotClass: 'Venn', options: {
      setsField: 'sets',
      sizeField: 'size',
      data,
      pointStyle: { fillOpacity: 0.85 },
      color: ['#9DF5CA', '#61DDAA', '#42C090'],
      label: {
        style: { lineHeight: 18 },
        formatter: (datum) =>
          datum.sets.length > 1
            ? `${datum.sets.join(' ∩ ')}: ${toPercent(datum.size / sum)}`
            : `${datum.label ?? datum.sets.join('')}: ${datum.size}`,
      },
    } };
})()

onMounted(() => {
  try {
    const PlotClass = G2Plot[payload.plotClass]
    if (!PlotClass) {
      throw new Error('未知的 G2Plot 图表类型: ' + payload.plotClass)
    }
    chart = new PlotClass(chartRef.value, payload.options)
    chart.render()
  } catch (err) {
    console.error('[AntV example error]', err)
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
</style>
