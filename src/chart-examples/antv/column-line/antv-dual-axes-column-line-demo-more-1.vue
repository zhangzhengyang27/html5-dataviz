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
  plotClass: 'DualAxes',
  options: {
    data: [data, data],
    xField: 'time',
    yField: ['consumeTime', 'completeTime'],
    meta: {
      consumeTime: {
        alias: '产出耗时',
        formatter: (v) => {
          return Number((v / 60).toFixed(2))
        },
      },
      completeTime: {
        alias: '完成时间',
        formatter: (v) => {
          return Number((v / 100).toFixed(1))
        },
      },
    },
    geometryOptions: [
      {
        geometry: 'column',
        color: '#586bce',
      },
      {
        geometry: 'line',
        color: '#29cae4',
      },
    ],
    xAxis: {
      label: {
        autoRotate: true,
        autoHide: false,
        autoEllipsis: false,
      },
      tickCount: data.length / 2,
    },
    yAxis: {
      consumeTime: {
        label: {
          formatter: (v) => {
            return `${v}分`
          },
        },
      },
      completeTime: {
        label: {
          formatter: (v) => {
            return `${v}`
          },
        },
      },
    },
    legend: {
      itemName: {
        formatter: (text, item) => {
          return item.value === 'consumeTime' ? '产出耗时(分)' : '完成时间(分)'
        },
      },
    },
    annotations: {
      consumeTime: [
        {
          type: 'line',
          top: true,
          start: ['2020-08-26', 'min'],
          end: ['2020-08-26', 'max'],
          text: {
            content: '发布时间点',
            position: 'end',
            autoRotate: false,
            style: {
              textAlign: 'start',
            },
          },
        },
      ],
      completeTime: [
        {
          type: 'line',
          top: true,
          start: ['min', 1000],
          end: ['max', 1000],
          style: {
            lineWidth: 1,
            lineDash: [3, 3],
          },
          text: {
            content: '完成时间阈值(1000s)',
            position: 'end',
            style: {
              textAlign: 'end',
            },
          },
        },
      ],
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
