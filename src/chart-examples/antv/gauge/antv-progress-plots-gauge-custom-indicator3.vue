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
  plotClass: 'Gauge',
  options: {
    percent: 0.75,
    range: {
      ticks: [0, 1 / 4, 1 / 2, 3 / 4, 1],
      color: ['#F4664A', '#FAAD14', '#30BF78', '#000'],
    },
    startAngle: -Math.PI,
    endAngle: 0,
    gaugeStyle: {
      // 因为圆角是借助重叠去实现的，所以建议填充色不要有透明度
      fillOpacity: 1,
      lineCap: 'round',
      stroke: '#fff',
      lineWidth: 4,
    },
    indicator: {
      shape: 'custom-gauge-indicator',
      pointer: {
        style: {
          stroke: '#30BF78',
          lineWidth: 1,
          fill: '#30BF78',
        },
      },
      pin: {
        style: {
          lineWidth: 2,
          stroke: '#D0D0D0',
          fill: '#D0D0D0',
        },
      },
    },
    // 为底部预留 annotation 的位置
    appendPadding: [0, 0, 80, 0],
    statistic: {
      content: {
        offsetY: 70,
        customHtml: () => {
          // 提示信息，可以考虑不在这里展示，用其它方案代替。
          // 否则，方案1: 考虑这里返回一个 div，然后用 createPortal 搞上去
          // 方案2: 监听事件，动态增加一个 tooltip 信息提示
          return `
          <div><span>安全</span>
            <span className="info-icon" data-info="安全指标" style="line-height:26px;"><img width="16" src="https://gw.alipayobjects.com/zos/antfincdn/wKEJBoEf4w/question-circle-o.png"></span>
          </div>
        `
        },
        style: {
          fontSize: '24px',
          lineHeight: '26px',
        },
      },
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
