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
    for (let d = 1; d <= 30; d++) {
      const rain = d % 7 === 0;
      const sunny = d % 5 === 0 && !rain;
      data.push({
        date: `2024-07-${String(d).padStart(2, '0')}`,
        minTemp: 18 + (d % 5),
        maxTemp: 28 + (d % 6),
        windDir: d % 2 ? '东南风' : '西北风',
        windSpeed: 2 + (d % 4),
        rain,
        sunny,
        cloud: !rain && !sunny,
      });
    }
    return { plotClass: 'Mix', options: {
      meta: {
        date: { sync: true },
        minTemp: { min: 0, max: 40 },
        maxTemp: { min: 0, max: 40 },
      },
      tooltip: {
        showMarkers: false,
        enterable: true,
        domStyles: { 'g2-tooltip': { width: '150px', padding: 0 } },
        customContent: (title, items) => {
          const row = items[0]?.data || {};
          const titleDom = `<div class="custom-tooltip-title">${row.date}</div>`;
          const tempDom = `<div class="custom-tooltip-value"><div class="custom-tooltip-temp"><span>低温</span><span>${row.minTemp}</span></div><div class="custom-tooltip-temp"><span>高温</span><span>${row.maxTemp}</span></div></div>`;
          const windDom = `<div class="custom-tooltip-wind"><span>风向:${row.windDir}</span><span>风速:${row.windSpeed}</span></div>`;
          return `<div class="background-image">${titleDom}${tempDom}${windDom}</div>`;
        },
      },
      views: [
        { type: 'line', options: { data, xField: 'date', yField: 'minTemp', color: '#4aa0f0', point: { size: 3 } } },
        { type: 'line', options: { data, xField: 'date', yField: 'maxTemp', color: '#f4664a', point: { size: 3 } } },
      ],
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
