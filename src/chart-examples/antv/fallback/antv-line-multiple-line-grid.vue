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
    ['Gas fuel', 'Cement production', 'Oil'].forEach((category, ci) => {
      for (let y = 1991; y <= 2020; y++) {
        data.push({ year: String(y), value: Math.round(120 + ci * 60 + (y - 1991) * 4 + (y % 7) * 5), category });
      }
    });
    return { plotClass: 'Line', options: {
      data: data.slice(data.length - 90).filter((item) => item.category === 'Gas fuel' || item.category === 'Cement production'),
      xField: 'year',
      yField: 'value',
      seriesField: 'category',
      xAxis: {
        nice: true,
        label: { rotate: Math.PI / 6, offset: 10, style: { fill: '#aaa', fontSize: 12 }, formatter: (name) => name },
        title: { text: '年份', style: { fontSize: 16 } },
        line: { style: { stroke: '#aaa' } },
        tickLine: { style: { lineWidth: 2, stroke: '#aaa' }, length: 5 },
        grid: { line: { style: { stroke: '#ddd', lineDash: [4, 2] } }, alternateColor: 'rgba(0,0,0,0.05)' },
      },
      yAxis: {
        label: {
          autoRotate: false,
          style: { fill: '#aaa', fontSize: 12 },
          formatter: (v) => `${v}`.replace(/\d{1,3}(?=(\d{3})+$)/g, (s) => `${s},`),
        },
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
