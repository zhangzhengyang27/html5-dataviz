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

const processData = [
  {
    probability: 0.1,
    'Average annual wage': 30000,
    education: '本科',
    'short occupation': '工程师',
    numbEmployed: 500,
  },
  {
    probability: 0.2,
    'Average annual wage': 42000,
    education: '硕士',
    'short occupation': '数据科学家',
    numbEmployed: 380,
  },
  {
    probability: 0.15,
    'Average annual wage': 26000,
    education: '专科',
    'short occupation': '设计师',
    numbEmployed: 420,
  },
  {
    probability: 0.3,
    'Average annual wage': 55000,
    education: '硕士',
    'short occupation': '产品经理',
    numbEmployed: 300,
  },
  {
    probability: 0.25,
    'Average annual wage': 48000,
    education: '本科',
    'short occupation': '教师',
    numbEmployed: 350,
  },
]
const labels = ['工程师', '数据科学家', '设计师', '产品经理', '教师']
const width = 600
const height = 400
const size = 36
const annotations = [
  { type: 'text', position: ['min', 'max'], content: '总数', style: { textAlign: 'left' } },
]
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
  plotClass: 'Scatter',
  options: {
    appendPadding: 30,
    data: processData,
    xField: 'probability',
    seriesField: 'numbEmployed',
    yField: 'education',
    colorField: 'numbEmployed',
    size: [2, 16],
    sizeField: 'education',
    shape: 'circle',
    yAxis: {
      nice: false,
      min: -20000,
      tickCount: 5,
      position: 'right',
      label: {
        formatter: (value) => {
          return Math.floor(value / 1000) + 'K'
        },
      },
      grid: {
        line: {
          style: {
            stroke: '#eee',
          },
        },
      },
      line: {
        style: {
          stroke: '#aaa',
        },
      },
    },
    tooltip: {
      fields: ['probability', 'Average annual wage', 'numbEmployed'],
    },
    legend: {
      position: 'top',
    },
    xAxis: {
      min: -0.04,
      max: 1.04,
      nice: false,
      grid: {
        line: {
          style: {
            stroke: '#eee',
          },
        },
      },
      line: false,
      label: false,
    },
    label: {
      formatter: (item) => {
        return labels.includes(item['short occupation']) ? item['short occupation'] : ''
      },
      offsetY: -10,
    },
    annotations: [
      {
        type: 'line',
        start: [-0.04, 100000],
        end: [1.04, 30000],
        style: {
          stroke: '#aaa',
        },
      },
      {
        type: 'text',
        position: ['1.03', 'max'],
        content: 'Average annual wage',
        style: {
          textAlign: 'right',
          fontWeight: '500',
          fill: 'rgb(92, 92, 92)',
        },
      },
      {
        type: 'text',
        position: ['1.03', 'min'],
        content: 'Most likely to \nbe automated ',
        style: {
          textAlign: 'right',
          fontWeight: '500',
          fill: 'rgb(92, 92, 92)',
        },
      },
      {
        type: 'text',
        position: ['-0.03', 'min'],
        content: 'Least likely to \nbe automated ',
        style: {
          textAlign: 'left',
          fontWeight: '500',
          fill: 'rgb(92, 92, 92)',
        },
      },
    ],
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
