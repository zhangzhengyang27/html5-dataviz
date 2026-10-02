<template>
  <div class="demo-container">
    <EChartDemo :on-ready="onReady" />
  </div>
</template>

<script setup>
import EChartDemo from '../../EChartDemo.vue'

async function onReady(ctx) {
  // 等待 v-chart 子组件挂载完成，确保 chartRef 可用
  const yearCount = 7
  const categoryCount = 30
  const xAxisData = []
  const customData = []
  const legendData = []
  const dataList = []
  legendData.push('trend')
  const encodeY = []
  for (var i = 0; i < yearCount; i++) {
    legendData.push(2010 + i + '')
    dataList.push([])
    encodeY.push(1 + i)
  }
  for (var i = 0; i < categoryCount; i++) {
    var val = Math.random() * 1000
    xAxisData.push('category' + i)
    var customVal = [i]
    customData.push(customVal)
    for (var j = 0; j < dataList.length; j++) {
      var value =
        j === 0
          ? ctx.echarts.number.round(val, 2)
          : ctx.echarts.number.round(
              Math.max(0, dataList[j - 1][i] + (Math.random() - 0.5) * 200),
              2
            )
      dataList[j].push(value)
      customVal.push(value)
    }
  }
  const option = {
    tooltip: {
      trigger: 'axis',
    },
    legend: {
      data: legendData,
      top: 20,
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
      data: xAxisData,
    },
    yAxis: {},
    series: [
      {
        type: 'custom',
        name: 'trend',
        renderItem: function (params, api) {
          var xValue = api.value(0)
          var currentSeriesIndices = api.currentSeriesIndices()
          var barLayout = api.barLayout({
            barGap: '30%',
            barCategoryGap: '20%',
            count: currentSeriesIndices.length - 1,
          })
          var points = []
          for (var i = 0; i < currentSeriesIndices.length; i++) {
            var seriesIndex = currentSeriesIndices[i]
            if (seriesIndex !== params.seriesIndex) {
              var point = api.coord([xValue, api.value(seriesIndex)])
              point[0] += barLayout[i - 1].offsetCenter
              point[1] -= 20
              points.push(point)
            }
          }
          var style = api.style({
            stroke: api.visual('color'),
            fill: 'none',
          })
          return {
            type: 'polyline',
            shape: {
              points: points,
            },
            style: style,
          }
        },
        itemStyle: {
          borderWidth: 2,
        },
        encode: {
          x: 0,
          y: encodeY,
        },
        data: customData,
        z: 100,
      },
      ...dataList.map(function (data, index) {
        return {
          type: 'bar',
          animation: false,
          name: legendData[index + 1],
          itemStyle: {
            opacity: 0.5,
          },
          data: data,
        }
      }),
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
