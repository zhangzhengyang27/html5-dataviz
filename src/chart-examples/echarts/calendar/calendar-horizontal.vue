<template>
  <div class="demo-container">
    <EChartDemo :on-ready="onReady" />
  </div>
</template>

<script setup>
import EChartDemo from '../../EChartDemo.vue'

async function onReady(ctx) {
  // 等待 v-chart 子组件挂载完成，确保 chartRef 可用
  function getVirtualData(year) {
    const date = +ctx.echarts.time.parse(year + '-01-01')
    const end = +ctx.echarts.time.parse(+year + 1 + '-01-01')
    const dayTime = 3600 * 24 * 1000
    const data = []
    for (let time = date; time < end; time += dayTime) {
      data.push([
        ctx.echarts.time.format(time, '{yyyy}-{MM}-{dd}', false),
        Math.floor(Math.random() * 1000),
      ])
    }
    return data
  }
  const option = {
    tooltip: {
      position: 'top',
    },
    visualMap: {
      min: 0,
      max: 1000,
      calculable: true,
      orient: 'horizontal',
      left: 'center',
      top: 'top',
    },
    calendar: [
      {
        range: '2017',
        cellSize: ['auto', 20],
      },
      {
        top: 260,
        range: '2016',
        cellSize: ['auto', 20],
      },
      {
        top: 450,
        range: '2015',
        cellSize: ['auto', 20],
        right: 5,
      },
    ],
    series: [
      {
        type: 'heatmap',
        coordinateSystem: 'calendar',
        calendarIndex: 0,
        data: getVirtualData('2017'),
      },
      {
        type: 'heatmap',
        coordinateSystem: 'calendar',
        calendarIndex: 1,
        data: getVirtualData('2016'),
      },
      {
        type: 'heatmap',
        coordinateSystem: 'calendar',
        calendarIndex: 2,
        data: getVirtualData('2015'),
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
