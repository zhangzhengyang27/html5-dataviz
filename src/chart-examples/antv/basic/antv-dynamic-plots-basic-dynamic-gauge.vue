<script setup>
const width = 600
const height = 400
const size = 36
import { ref, onMounted } from 'vue'
import { Gauge } from '@antv/g2plot'

const chartRef = ref(null)

onMounted(() => {
  const color = ['#F4664A', '#FAAD14', '#30BF78']
  const getColor = (percent) => {
    return percent < 0.4 ? color[0] : percent < 0.6 ? color[1] : color[2]
  }
  const chart = new Gauge(chartRef.value, {
    percent: 0.2,
    range: {
      color: getColor(0.2),
    },
    indicator: {
      pointer: {
        style: {
          stroke: '#D0D0D0',
        },
      },
      pin: {
        style: {
          stroke: '#D0D0D0',
        },
      },
    },
    axis: {
      label: {
        formatter(v) {
          return Number(v) * 100
        },
      },
      subTickLine: {
        count: 3,
      },
    },
    statistic: {
      content: {
        formatter: ({ percent }) => `Rate: ${(percent * 100).toFixed(0)}%`,
      },
      style: {
        fontSize: 60,
      },
    },
    animation: false,
  })

  chart.render()

  let data = 0.2
  const interval = setInterval(() => {
    if (data >= 0.85) {
      clearInterval(interval)
    } else {
      data += 0.001
      chart.changeData(data)
      chart.update({ range: { color: getColor(data) } })
    }
  }, 100)
})
</script>

<template>
  <div class="chart-wrap">
    <div ref="chartRef" class="chart-container"></div>
  </div>
</template>

<style scoped>
.chart-wrap {
  width: 100%;
  height: 100%;
  padding: 16px;
  box-sizing: border-box;
}
.chart-container {
  width: 100%;
  height: 100%;
}
</style>
