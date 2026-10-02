<template>
  <div class="demo-container">
    <EChartDemo :on-ready="onReady" />
  </div>
</template>

<script setup>
import EChartDemo from '../../EChartDemo.vue'

async function onReady(ctx) {
  // 等待 v-chart 子组件挂载完成，确保 chartRef 可用
  const data = []
  const dataCount = 7
  for (let i = 0; i < dataCount; i++) {
    data.push([
      ctx.echarts.number.round(Math.random() * 100),
      ctx.echarts.number.round(Math.random() * 400),
    ])
  }
  const option = {
    tooltip: {
      trigger: 'axis',
    },
    legend: {
      data: ['bar', 'error'],
    },
    dataZoom: [
      {
        type: 'slider',
        filterMode: 'none',
      },
      {
        type: 'inside',
        filterMode: 'none',
      },
    ],
    xAxis: {},
    yAxis: {},
    series: [
      {
        type: 'custom',
        renderItem: function (params, api) {
          if (params.context.rendered) {
            return
          }
          params.context.rendered = true
          let points = []
          for (let i = 0; i < data.length; i++) {
            points.push(api.coord(data[i]))
          }
          let color = api.visual('color')
          return {
            type: 'polygon',
            transition: ['shape'],
            shape: {
              points: points,
            },
            style: api.style({
              fill: color,
              stroke: ctx.echarts.color.lift(color, 0.1),
            }),
          }
        },
        clip: true,
        data: data,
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
