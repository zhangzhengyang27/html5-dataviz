<template>
  <div class="demo-container">
    <EChartDemo :on-ready="onReady" />
  </div>
</template>

<script setup>
import EChartDemo from '../../EChartDemo.vue'

async function onReady(ctx) {
  // 等待 v-chart 子组件挂载完成，确保 chartRef 可用
  function genData(len, offset) {
    let arr = new Float32Array(len * 2)
    let off = 0
    for (let i = 0; i < len; i++) {
      let x = +Math.random() * 10
      let y = +Math.sin(x) - x * (len % 2 ? 0.1 : -0.1) * Math.random() + (offset || 0) / 10
      arr[off++] = x
      arr[off++] = y
    }
    return arr
  }
  const data1 = genData(5e5)
  const data2 = genData(5e5, 10)
  const option = {
    title: {
      text: ctx.echarts.format.addCommas(data1.length / 2 + data2.length / 2) + ' Points',
    },
    tooltip: {},
    toolbox: {
      left: 'center',
      feature: {
        dataZoom: {},
      },
    },
    legend: {
      orient: 'vertical',
      right: 10,
    },
    xAxis: [{}],
    yAxis: [{}],
    dataZoom: [
      {
        type: 'inside',
      },
      {
        type: 'slider',
      },
    ],
    animation: false,
    series: [
      {
        name: 'A',
        type: 'scatter',
        data: data1,
        dimensions: ['x', 'y'],
        symbolSize: 3,
        itemStyle: {
          opacity: 0.4,
        },
        large: true,
      },
      {
        name: 'B',
        type: 'scatter',
        data: data2,
        dimensions: ['x', 'y'],
        symbolSize: 3,
        itemStyle: {
          opacity: 0.4,
        },
        large: true,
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
