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
  { title: '肖申克的救赎', rate: 9.7, type: '剧情' },
  { title: '霸王别姬', rate: 9.6, type: '剧情' },
  { title: '千与千寻', rate: 9.4, type: '动画' },
  { title: '泰坦尼克号', rate: 9.5, type: '爱情' },
  { title: '盗梦空间', rate: 9.4, type: '科幻' },
  { title: '星际穿越', rate: 9.4, type: '科幻' },
  { title: '忠犬八公', rate: 9.4, type: '剧情' },
  { title: '楚门的世界', rate: 9.4, type: '剧情' },
  { title: '海豚湾', rate: 9.3, type: '纪录' },
  { title: '机器人总动员', rate: 9.3, type: '动画' },
  { title: '三傻大闹宝莱坞', rate: 9.2, type: '喜剧' },
  { title: '放牛班的春天', rate: 9.3, type: '音乐' },
  { title: '疯狂动物城', rate: 9.2, type: '动画' },
  { title: '无间道', rate: 9.3, type: '犯罪' },
  { title: '教父', rate: 9.3, type: '犯罪' },
  { title: '龙猫', rate: 9.2, type: '动画' },
  { title: '当幸福来敲门', rate: 9.2, type: '剧情' },
  { title: '怦然心动', rate: 9.1, type: '爱情' },
]
const payload = {
  plotClass: 'WordCloud',
  options: {
    data,
    wordField: 'title',
    weightField: 'rate',
    colorField: 'type',
    legend: {},
    imageMask:
      'https://gw.alipayobjects.com/zos/antfincdn/Qw7Xbn76kM/53176454-747c-4f0a-a9e5-936aa66a0082.png',
    wordStyle: {
      fontFamily: 'Avenir',
      fontSize: [8, 16],
    },
    state: {
      active: {
        style: {
          lineWidth: 0,
          shadowBlur: 4,
          shadowColor: 'rgba(0,0,0,0.3)',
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
