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
    const data = [];
    const categories = ['Electronics', 'Fashion', 'Grocery'];
    const start = new Date('2023-01-01').getTime();
    for (let i = 0; i < 365; i++) {
      const year = new Date(start + i * 86400000).toISOString().slice(0, 10);
      categories.forEach((category, ci) => {
        data.push({ year, value: Math.round(200 + Math.sin(i / 9 + ci) * 120 + (i % 17) * 2), category });
      });
    }
    return { plotClass: 'Area', options: {
      data,
      xField: 'year',
      yField: 'value',
      seriesField: 'category',
      color: ['#6897a7', '#8bc0d6', '#60d7a7'],
      xAxis: { type: 'time', mask: 'YYYY-MM' },
      yAxis: { label: { formatter: (v) => `${v}`.replace(/\d{1,3}(?=(\d{3})+$)/g, (s) => `${s},`) } },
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
