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
    [40, -10],
    [-30, -5],
    [-76.5, 20],
    [-63.5, 40],
    [-22.1, 50],
  ]
  const option = {
    title: {
      text: 'Try Dragging these Points',
      left: 'center',
    },
    tooltip: {
      triggerOn: 'none',
      formatter: function (params) {
        return 'X: ' + params.data[0].toFixed(2) + '<br>Y: ' + params.data[1].toFixed(2)
      },
    },
    grid: {
      top: '8%',
      bottom: '12%',
    },
    xAxis: {
      min: -100,
      max: 70,
      type: 'value',
      axisLine: { onZero: false },
    },
    yAxis: {
      min: -30,
      max: 60,
      type: 'value',
      axisLine: { onZero: false },
    },
    dataZoom: [
      {
        type: 'slider',
        xAxisIndex: 0,
        filterMode: 'none',
      },
      {
        type: 'slider',
        yAxisIndex: 0,
        filterMode: 'none',
      },
      {
        type: 'inside',
        xAxisIndex: 0,
        filterMode: 'none',
      },
      {
        type: 'inside',
        yAxisIndex: 0,
        filterMode: 'none',
      },
    ],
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
  const timer = setTimeout(function () {
    // Add shadow circles (which is not visible) to enable drag.
    ctx.setOption({
      graphic: data.map(function (item, dataIndex) {
        return {
          type: 'circle',
          position: ctx.myChart.convertToPixel('grid', item),
          shape: {
            cx: 0,
            cy: 0,
            r: symbolSize / 2,
          },
          invisible: true,
          draggable: true,
          ondrag: function (dx, dy) {
            onPointDragging(dataIndex, [this.x, this.y])
          },
          onmousemove: function () {
            showTooltip(dataIndex)
          },
          onmouseout: function () {
            hideTooltip(dataIndex)
          },
          z: 100,
        }
      }),
    })
  }, 0)
  window.addEventListener('resize', updatePosition)
  ctx.myChart.on('dataZoom', updatePosition)
  function updatePosition() {
    ctx.setOption({
      graphic: data.map(function (item, dataIndex) {
        return {
          position: ctx.myChart.convertToPixel('grid', item),
        }
      }),
    })
  }
  function showTooltip(dataIndex) {
    ctx.myChart.dispatchAction({
      type: 'showTip',
      seriesIndex: 0,
      dataIndex: dataIndex,
    })
  }
  function hideTooltip(dataIndex) {
    ctx.myChart.dispatchAction({
      type: 'hideTip',
    })
  }
  function onPointDragging(dataIndex, pos) {
    data[dataIndex] = ctx.myChart.convertFromPixel('grid', pos)
    // Update data
    ctx.setOption({
      series: [
        {
          id: 'a',
          data: data,
        },
      ],
    })
  }

  return () => clearTimeout(timer)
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
