<template>
  <div class="demo-container">
    <EChartDemo :setup="setup" />
  </div>
</template>

<script setup>
import EChartDemo from '../../EChartDemo.vue'

function setup(ctx) {
  // 等待 v-chart 子组件挂载完成，确保 chartRef 可用
  const symbolSize = 20
  const data = [
    [15, 0],
    [-50, 10],
    [-56.5, 20],
    [-46.5, 30],
    [-22.1, 40],
  ]
  const option = {
    title: {
      text: 'Click to Add Points',
    },
    tooltip: {
      formatter: function (params) {
        var data = params.data || [0, 0]
        return data[0].toFixed(2) + ', ' + data[1].toFixed(2)
      },
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      containLabel: true,
    },
    xAxis: {
      min: -60,
      max: 20,
      type: 'value',
      axisLine: { onZero: false },
    },
    yAxis: {
      min: 0,
      max: 40,
      type: 'value',
      axisLine: { onZero: false },
    },
    series: [
      {
        id: 'a',
        type: 'line',
        smooth: true,
        symbolSize: symbolSize,
        data: data,
      },
    ],
  }
  ctx.setOption(option)
  var zr = ctx.myChart.getZr()
  zr.on('click', function (params) {
    var pointInPixel = [params.offsetX, params.offsetY]
    var pointInGrid = ctx.myChart.convertFromPixel('grid', pointInPixel)
    if (ctx.myChart.containPixel('grid', pointInPixel)) {
      data.push(pointInGrid)
      ctx.setOption({
        series: [
          {
            id: 'a',
            data: data,
          },
        ],
      })
    }
  })
  zr.on('mousemove', function (params) {
    var pointInPixel = [params.offsetX, params.offsetY]
    zr.setCursorStyle(ctx.myChart.containPixel('grid', pointInPixel) ? 'copy' : 'default')
  })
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
