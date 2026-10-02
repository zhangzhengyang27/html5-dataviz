<template>
  <div class="demo-container">
    <EChartDemo :setup="setup" />
  </div>
</template>

<script setup>
import EChartDemo from '../../EChartDemo.vue'

function setup(ctx) {
  // 等待 v-chart 子组件挂载完成，确保 chartRef 可用
  ctx.myChart.showLoading()
  ctx.fetchJson('/data/asset/data/masterPainterColorChoice.json').then(function (json) {
    ctx.myChart.hideLoading()
    var data = json[0].x.map(function (x, idx) {
      return [+x, +json[0].y[idx]]
    })
    const option = {
      title: {
        text: 'Master Painter Color Choices Throughout History',
        subtext: 'Data From Plot.ly',
        left: 'right',
      },
      xAxis: {
        type: 'value',
        splitLine: {
          show: false,
        },
        scale: true,
        splitNumber: 5,
        max: 'dataMax',
        axisLabel: {
          formatter: function (val) {
            return val + 's'
          },
        },
      },
      yAxis: {
        type: 'value',
        min: 0,
        max: 360,
        interval: 60,
        name: 'Hue',
        splitLine: {
          show: false,
        },
      },
      series: [
        {
          name: 'scatter',
          type: 'scatter',
          symbolSize: function (val, param) {
            return json[0].marker.size[param.dataIndex] / json[0].marker.sizeref
          },
          itemStyle: {
            color: function (param) {
              return json[0].marker.color[param.dataIndex]
            },
          },
          data: data,
        },
      ],
    }
    ctx.setOption(option)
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
