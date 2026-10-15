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
    const deepMix = (base, over) => {
      const out = { ...base };
      for (const k of Object.keys(over)) {
        out[k] = over[k] && typeof over[k] === 'object' && !Array.isArray(over[k]) ? deepMix(out[k] ?? {}, over[k]) : over[k];
      }
      return out;
    };
    const theme = {};
    const data = ['杭州', '广州', '上海', '哈尔滨', '拉萨', '北京'].map((城市, i) => ({ 城市, 销售额: Math.round(120 + i * 90 + (i % 3) * 40) }));
    return { plotClass: 'Column', options: {
      data,
      xField: '城市',
      yField: '销售额',
      xAxis: { label: { autoRotate: false } },
      appendPadding: 10,
      theme: deepMix({}, theme, {
        components: {
          scrollbar: {
            default: { style: { trackColor: 'rgba(255,255,255,0.05)', thumbColor: 'rgba(255,255,255,0.25)' } },
            hover: { style: { thumbColor: 'rgba(255,255,255,0.6)' } },
          },
        },
      }),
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
