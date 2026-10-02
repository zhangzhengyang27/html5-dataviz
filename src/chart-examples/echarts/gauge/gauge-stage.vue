<template>
  <div class="demo-container">
    <EChartDemo :setup="setup" />
  </div>
</template>

<script setup>
import EChartDemo from '../../EChartDemo.vue'

const initialOption = {
  series: [
    {
      type: 'gauge',
      axisLine: {
        lineStyle: {
          width: 30,
          color: [
            [0.3, '#67e0e3'],
            [0.7, '#37a2da'],
            [1, '#fd666d'],
          ],
        },
      },
      pointer: {
        itemStyle: {
          color: 'auto',
        },
      },
      axisTick: {
        distance: -30,
        length: 8,
        lineStyle: {
          color: '#fff',
          width: 2,
        },
      },
      splitLine: {
        distance: -30,
        length: 30,
        lineStyle: {
          color: '#fff',
          width: 4,
        },
      },
      axisLabel: {
        color: 'inherit',
        distance: 40,
        fontSize: 20,
      },
      detail: {
        valueAnimation: true,
        formatter: '{value} km/h',
        color: 'inherit',
      },
      data: [
        {
          value: 70,
        },
      ],
    },
  ],
}

function setup(ctx) {
  ctx.setOption(initialOption)
  const timer = setInterval(() => {
    ctx.setOption({
      series: [
        {
          data: [
            {
              value: +(Math.random() * 100).toFixed(2),
            },
          ],
        },
      ],
    })
  }, 2000)
  // 返回清理函数，组件卸载时由 EChartDemo 统一调用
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
