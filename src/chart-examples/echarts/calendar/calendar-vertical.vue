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
      formatter: function (p) {
        const format = ctx.echarts.time.format(p.data[0], '{yyyy}-{MM}-{dd}', false)
        return format + ': ' + p.data[1]
      },
    },
    visualMap: {
      min: 0,
      max: 1000,
      calculable: true,
      orient: 'vertical',
      left: '670',
      top: 'center',
    },
    calendar: [
      {
        orient: 'vertical',
        range: '2015',
      },
      {
        left: 300,
        orient: 'vertical',
        range: '2016',
      },
      {
        left: 520,
        cellSize: [20, 'auto'],
        bottom: 10,
        orient: 'vertical',
        range: '2017',
        dayLabel: {
          margin: 5,
        },
      },
    ],
    series: [
      {
        type: 'heatmap',
        coordinateSystem: 'calendar',
        calendarIndex: 0,
        data: getVirtualData('2015'),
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
        data: getVirtualData('2017'),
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
