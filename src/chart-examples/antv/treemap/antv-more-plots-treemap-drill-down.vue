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

const rootData = {
  name: 'root',
  children: [
    {
      name: '品类一',
      value: 100,
      children: [
        { name: '子类A', value: 60 },
        { name: '子类B', value: 40 },
      ],
    },
    {
      name: '品类二',
      value: 80,
      children: [
        { name: '子类C', value: 50 },
        { name: '子类D', value: 30 },
      ],
    },
  ],
}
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
    data: rootData,
    colorField: 'type',
    legend: {
      position: 'top-left',
    },
    tooltip: {
      formatter: (v) => {
        const root = v.path[v.path.length - 1]
        return {
          name: v.name,
          value: `${v.value}(总占比${((v.value / root.value) * 100).toFixed(2)}%)`,
        }
      },
    },
    // use `drilldown: { enabled: true }` to
    // replace `interactions: [{ type: 'treemap-drill-down' }]`
    interactions: [{ type: 'treemap-drill-down' }],
    // drilldown: {
    //   enabled: true,
    //   breadCrumb: {
    //     rootText: '初始',
    //   },
    // },
    // 开启动画
    animation: {},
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
