<template>
  <div class="demo-container">
    <EChartDemo :on-ready="onReady" />
  </div>
</template>

<script setup>
import EChartDemo from '../../EChartDemo.vue'

async function onReady(ctx) {
  // 等待 v-chart 子组件挂载完成，确保 chartRef 可用
  var categoryData = []
  var errorData = []
  var barData = []
  var dataCount = 100
  for (var i = 0; i < dataCount; i++) {
    var val = Math.random() * 1000
    categoryData.push('category' + i)
    errorData.push([
      i,
      ctx.echarts.number.round(Math.max(0, val - Math.random() * 100)),
      ctx.echarts.number.round(val + Math.random() * 80),
    ])
    barData.push(ctx.echarts.number.round(val, 2))
  }
  const option = {
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow',
      },
    },
    title: {
      text: 'Error bar chart',
    },
    legend: {
      data: ['bar', 'error'],
      top: 20,
      right: 30,
    },
    dataZoom: [
      {
        type: 'slider',
        start: 50,
        end: 70,
      },
      {
        type: 'inside',
        start: 50,
        end: 70,
      },
    ],
    xAxis: {
      data: categoryData,
    },
    yAxis: {},
    series: [
      {
        type: 'bar',
        name: 'bar',
        data: barData,
        itemStyle: {
          color: '#77bef7',
        },
      },
      {
        type: 'custom',
        name: 'error',
        itemStyle: {
          borderWidth: 1.5,
        },
        renderItem: function (params, api) {
          var xValue = api.value(0)
          var highPoint = api.coord([xValue, api.value(1)])
          var lowPoint = api.coord([xValue, api.value(2)])
          var halfWidth = api.size([1, 0])[0] * 0.1
          var style = api.style({
            stroke: api.visual('color'),
            fill: undefined,
          })
          return {
            type: 'group',
            children: [
              {
                type: 'line',
                transition: ['shape'],
                shape: {
                  x1: highPoint[0] - halfWidth,
                  y1: highPoint[1],
                  x2: highPoint[0] + halfWidth,
                  y2: highPoint[1],
                },
                style: style,
              },
              {
                type: 'line',
                transition: ['shape'],
                shape: {
                  x1: highPoint[0],
                  y1: highPoint[1],
                  x2: lowPoint[0],
                  y2: lowPoint[1],
                },
                style: style,
              },
              {
                type: 'line',
                transition: ['shape'],
                shape: {
                  x1: lowPoint[0] - halfWidth,
                  y1: lowPoint[1],
                  x2: lowPoint[0] + halfWidth,
                  y2: lowPoint[1],
                },
                style: style,
              },
            ],
          }
        },
        encode: {
          x: 0,
          y: [1, 2],
        },
        data: errorData,
        z: 100,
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
