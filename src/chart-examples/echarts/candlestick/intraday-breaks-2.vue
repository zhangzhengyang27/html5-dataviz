<template>
  <div class="demo-container">
    <EChartDemo :on-ready="onReady" />
  </div>
</template>

<script setup>
import EChartDemo from '../../EChartDemo.vue'

async function onReady(ctx) {
  // 等待 v-chart 子组件挂载完成，确保 chartRef 可用
  var formatTime = ctx.echarts.time.format
  var _data = generateData1()
  const option = {
    // Choose axis ticks based on UTC time.
    useUTC: true,
    title: {
      text: 'Intraday Chart with Breaks (Single Day)',
      left: 'center',
    },
    tooltip: {
      show: true,
      trigger: 'axis',
    },
    xAxis: [
      {
        type: 'time',
        interval: 1000 * 60 * 30, // 30 minutes
        axisLabel: {
          showMinLabel: true,
          showMaxLabel: true,
          formatter: (value, index, extra) => {
            if (!extra || !extra.break) {
              // The third parameter is `useUTC: true`.
              return formatTime(value, '{HH}:{mm}', true)
            }
            // Only render the label on break start, but not on break end.
            if (extra.break.type === 'start') {
              return (
                formatTime(extra.break.start, '{HH}:{mm}', true) +
                '/' +
                formatTime(extra.break.end, '{HH}:{mm}', true)
              )
            }
            return ''
          },
        },
        breakLabelLayout: {
          // Disable auto move of break labels if overlapping,
          // and use `axisLabel.formatter` to control the label display.
          moveOverlap: false,
        },
        breaks: [
          {
            start: _data.breakStart,
            end: _data.breakEnd,
            gap: 0,
          },
        ],
        breakArea: {
          expandOnClick: false,
          zigzagAmplitude: 0,
          zigzagZ: 200,
        },
      },
    ],
    yAxis: {
      type: 'value',
      min: 'dataMin',
    },
    dataZoom: [
      {
        type: 'inside',
        xAxisIndex: 0,
      },
      {
        type: 'slider',
        xAxisIndex: 0,
      },
    ],
    series: [
      {
        type: 'line',
        symbolSize: 0,
        data: _data.seriesData,
      },
    ],
  }
  ctx.setOption(option)
  /**
   * Generate random data, not relevant to echarts API.
   */
  function generateData1() {
    var seriesData = []
    var time = new Date('2024-04-09T09:30:00Z')
    var endTime = new Date('2024-04-09T15:00:00Z').getTime()
    var breakStart = new Date('2024-04-09T11:30:00Z').getTime()
    var breakEnd = new Date('2024-04-09T13:00:00Z').getTime()
    for (var val = 1669; time.getTime() <= endTime;) {
      if (time.getTime() <= breakStart || time.getTime() >= breakEnd) {
        val = val + Math.floor((Math.random() - 0.5 * Math.sin(val / 1000)) * 20 * 100) / 100
        val = +val.toFixed(2)
        seriesData.push([time.getTime(), val])
      }
      time.setMinutes(time.getMinutes() + 1)
    }
    return {
      seriesData: seriesData,
      breakStart: breakStart,
      breakEnd: breakEnd,
    }
  }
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
