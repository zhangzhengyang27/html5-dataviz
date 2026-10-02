<template>
  <div class="demo-container">
    <EChartDemo :setup="setup" />
  </div>
</template>

<script setup>
import EChartDemo from '../../EChartDemo.vue'

function setup(ctx) {
  // 等待 v-chart 子组件挂载完成，确保 chartRef 可用
  function randomData() {
    now = new Date(+now + oneDay)
    value = value + Math.random() * 21 - 10
    return {
      name: now.toString(),
      value: [[now.getFullYear(), now.getMonth() + 1, now.getDate()].join('/'), Math.round(value)],
    }
  }
  let data = []
  let now = new Date(1997, 9, 3)
  let oneDay = 24 * 3600 * 1000
  let value = Math.random() * 1000
  for (var i = 0; i < 1000; i++) {
    data.push(randomData())
  }
  const option = {
    title: {
      text: 'Dynamic Data & Time Axis',
    },
    tooltip: {
      trigger: 'axis',
      formatter: function (params) {
        params = params[0]
        var date = new Date(params.name)
        return (
          date.getDate() +
          '/' +
          (date.getMonth() + 1) +
          '/' +
          date.getFullYear() +
          ' : ' +
          params.value[1]
        )
      },
      axisPointer: {
        animation: false,
      },
    },
    xAxis: {
      type: 'time',
      splitLine: {
        show: false,
      },
    },
    yAxis: {
      type: 'value',
      boundaryGap: [0, '100%'],
      splitLine: {
        show: false,
      },
    },
    series: [
      {
        name: 'Fake Data',
        type: 'line',
        showSymbol: false,
        data: data,
      },
    ],
  }
  ctx.setOption(option)
  const timer = setInterval(function () {
    for (var i = 0; i < 5; i++) {
      data.shift()
      data.push(randomData())
    }
    ctx.setOption({
      series: [
        {
          data: data,
        },
      ],
    })
  }, 1000)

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
