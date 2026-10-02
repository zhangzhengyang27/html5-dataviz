<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'

const chartRef = ref<HTMLElement>()
let chart: echarts.ECharts | null = null

const placeHoledStyle = {
  normal: {
    barBorderColor: 'rgba(0,0,0,0)',
    color: 'rgba(0,0,0,0)',
  },
  emphasis: {
    barBorderColor: 'rgba(0,0,0,0)',
    color: 'rgba(0,0,0,0)',
  },
}

const dataStyle = {
  normal: {
    barBorderColor: 'rgba(0,102,255,1)',
    color: function () {
      return 'rgba(0,102,255,0.3)'
    },
    label: {
      show: false,
    },
  },
}

onMounted(() => {
  if (!chartRef.value) return
  chart = echarts.init(chartRef.value)

  const option = {
    title: { show: false },
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow',
      },
      textStyle: {
        color: '#FFF',
        fontSize: 12,
      },
      formatter: '{b}<br/>{a0}:{c0}%<br/>{a2}:{c2}%<br/>{a4}:{c4}%<br/>{a6}:{c6}%',
    },
    legend: {
      left: 'center',
      itemGap: 4,
      itemWidth: 14,
      itemHeight: 10,
      top: 'top',
      textStyle: {
        fontWeight: 'bolder',
        color: '#B7E1FF',
        fontSize: 9,
      },
      data: ['项目投标', '投标进度', '项目进行', '项目交付'],
    },
    toolbox: { show: false },
    grid: {
      left: 70,
      top: 26,
      right: 10,
      bottom: 10,
    },
    xAxis: [
      {
        type: 'value',
        position: 'top',
        axisLine: {
          lineStyle: { color: '#09F' },
        },
        splitLine: {
          lineStyle: { color: '#09F' },
        },
        axisLabel: { show: false },
      },
    ],
    yAxis: [
      {
        type: 'category',
        data: ['重大业务1', '重大业务2', '重大业务3', '重大业务4'],
        axisLabel: {
          textStyle: {
            color: '#B7E1FF',
            fontSize: 10,
          },
        },
        axisLine: {
          lineStyle: {
            color: '#09F',
          },
        },
        splitLine: {
          lineStyle: { color: '#09F' },
        },
      },
    ],
    series: [
      {
        name: '项目投标',
        type: 'bar',
        stack: '进度',
        itemStyle: dataStyle,
        data: [100, 100, 100, 70],
      },
      {
        name: '项目投标',
        type: 'bar',
        stack: '进度',
        itemStyle: placeHoledStyle,
        data: [0, 0, 0, 30],
      },
      {
        name: '投标进度',
        type: 'bar',
        stack: '进度',
        itemStyle: dataStyle,
        data: [100, 100, 42, 0],
      },
      {
        name: '投标进度',
        type: 'bar',
        stack: '进度',
        itemStyle: placeHoledStyle,
        data: [0, 0, 58, 100],
      },
      {
        name: '项目进行',
        type: 'bar',
        stack: '进度',
        itemStyle: dataStyle,
        data: [100, 100, 0, 0],
      },
      {
        name: '项目进行',
        type: 'bar',
        stack: '进度',
        itemStyle: placeHoledStyle,
        data: [0, 0, 100, 100],
      },
      {
        name: '项目交付',
        type: 'bar',
        stack: '进度',
        itemStyle: dataStyle,
        data: [71, 50, 0, 0],
      },
      {
        name: '项目交付',
        type: 'bar',
        stack: '进度',
        itemStyle: placeHoledStyle,
        data: [29, 50, 100, 100],
      },
    ],
  }

  chart.setOption(option)
})

onUnmounted(() => {
  chart?.dispose()
})
</script>

<template>
  <div ref="chartRef" class="w-full h-full" />
</template>
