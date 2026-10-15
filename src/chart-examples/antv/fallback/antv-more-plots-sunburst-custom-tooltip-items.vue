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
    const data = {
      name: 'root',
      children: [
        { name: '科技', children: [{ name: '半导体', sum: 120 }, { name: '软件', sum: 80 }, { name: '硬件', sum: 60 }] },
        { name: '消费', children: [{ name: '食品', sum: 90 }, { name: '服装', sum: 70 }] },
        { name: '金融', children: [{ name: '银行', sum: 100 }, { name: '保险', sum: 50 }] },
      ],
    };
    return { plotClass: 'Sunburst', options: {
      data,
      innerRadius: 0.3,
      interactions: [{ type: 'element-active' }],
      hierarchyConfig: { field: 'sum' },
      tooltip: {
        customItems: (items) =>
          items.map((item) => ({
            ...item,
            name: String(item.name).length > 16 ? `${String(item.name).slice(0, 8)}…${String(item.name).slice(-6)}` : item.name,
          })),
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
