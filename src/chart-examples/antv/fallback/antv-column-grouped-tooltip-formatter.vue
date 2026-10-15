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
    ['家电', '数码', '家具'].forEach((product_type) => {
      ['子类A', '子类B'].forEach((product_sub_type) => {
        ['男', '女'].forEach((sex) => {
          data.push({ product_type, product_sub_type, sex, order_amt: Math.round(100 + Math.random() * 400) });
        });
      });
    });
    return { plotClass: 'Column', options: {
      data,
      xField: 'product_type',
      yField: 'order_amt',
      isGroup: true,
      isStack: true,
      seriesField: 'product_sub_type',
      groupField: 'sex',
      tooltip: {
        formatter: (datum) => ({
          name: `${datum.product_sub_type} ${datum.sex === '男' ? '👦' : '👧'}`,
          value: datum.order_amt,
        }),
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
