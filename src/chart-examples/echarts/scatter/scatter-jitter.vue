<template>
  <div class="demo-container">
    <EChartDemo :setup="setup" />
  </div>
</template>

<script setup>
import EChartDemo from '../../EChartDemo.vue'

function setup(ctx) {
  // 等待 v-chart 子组件挂载完成，确保 chartRef 可用
  const grid = {
    left: 80,
    right: 50,
  }
  const width = ctx.myChart.getWidth() - grid.left - grid.right
  const data = []
  for (let day = 0; day < 7; ++day) {
    for (let i = 0; i < 1000; ++i) {
      const y = Math.tan(i) / 2 + 7
      data.push([day, y, Math.random()])
    }
  }
  const option = {
    title: {
      text: 'Scatter with Jittering',
    },
    grid,
    xAxis: {
      type: 'category',
      jitter: (width / 7) * 0.8,
      data: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    },
    yAxis: {
      type: 'value',
      max: 10,
      min: 0,
    },
    series: [
      {
        name: 'Sleeping Hours',
        type: 'scatter',
        data,
        colorBy: 'data',
        itemStyle: {
          opacity: 0.4,
        },
      },
    ],
  }
  ctx.setOption(option)
}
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
</style>
