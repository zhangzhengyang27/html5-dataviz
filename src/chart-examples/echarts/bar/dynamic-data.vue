<template>
  <div class="demo-container">
    <EChartDemo :setup="setup" />
  </div>
</template>

<script setup>
import EChartDemo from '../../EChartDemo.vue'

function setup(ctx) {
  // 等待 v-chart 子组件挂载完成，确保 chartRef 可用
  const app = {}
  const categories = (function () {
    let now = new Date()
    let res = []
    let len = 10
    while (len--) {
      res.unshift(now.toLocaleTimeString().replace(/^\D*/, ''))
      now = new Date(+now - 2000)
    }
    return res
  })()
  const categories2 = (function () {
    let res = []
    let len = 10
    while (len--) {
      res.push(10 - len - 1)
    }
    return res
  })()
  const data = (function () {
    let res = []
    let len = 10
    while (len--) {
      res.push(Math.round(Math.random() * 1000))
    }
    return res
  })()
  const data2 = (function () {
    let res = []
    let len = 0
    while (len < 10) {
      res.push(+(Math.random() * 10 + 5).toFixed(1))
      len++
    }
    return res
  })()
  const option = {
    title: {
      text: 'Dynamic Data',
    },
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'cross',
        label: {
          backgroundColor: '#283b56',
        },
      },
    },
    legend: {},
    toolbox: {
      show: true,
      feature: {
        dataView: { readOnly: false },
        restore: {},
        saveAsImage: {},
      },
    },
    dataZoom: {
      show: false,
      start: 0,
      end: 100,
    },
    xAxis: [
      {
        type: 'category',
        boundaryGap: true,
        data: categories,
      },
      {
        type: 'category',
        boundaryGap: true,
        data: categories2,
      },
    ],
    yAxis: [
      {
        type: 'value',
        scale: true,
        name: 'Price',
        max: 30,
        min: 0,
        boundaryGap: [0.2, 0.2],
      },
      {
        type: 'value',
        scale: true,
        name: 'Order',
        max: 1200,
        min: 0,
        boundaryGap: [0.2, 0.2],
      },
    ],
    series: [
      {
        name: 'Dynamic Bar',
        type: 'bar',
        xAxisIndex: 1,
        yAxisIndex: 1,
        data: data,
      },
      {
        name: 'Dynamic Line',
        type: 'line',
        data: data2,
      },
    ],
  }
  ctx.setOption(option)
  app.count = 11
  const timer = setInterval(function () {
    let axisData = new Date().toLocaleTimeString().replace(/^\D*/, '')
    data.shift()
    data.push(Math.round(Math.random() * 1000))
    data2.shift()
    data2.push(+(Math.random() * 10 + 5).toFixed(1))
    categories.shift()
    categories.push(axisData)
    categories2.shift()
    categories2.push(app.count++)
    ctx.setOption({
      xAxis: [
        {
          data: categories,
        },
        {
          data: categories2,
        },
      ],
      series: [
        {
          data: data,
        },
        {
          data: data2,
        },
      ],
    })
  }, 2100)

  return () => clearInterval(timer)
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
