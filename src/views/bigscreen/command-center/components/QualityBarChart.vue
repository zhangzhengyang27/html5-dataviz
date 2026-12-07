<script setup lang="ts">
const themeColor = ['#F35331', '#2499F8', '#3DF098', '#33B734']

const option = {
  title: {
    show: false,
    text: 'AUDIT',
    left: 'center',
    textStyle: {
      color: '#F00',
      fontSize: 16,
    },
  },
  xAxis: {
    data: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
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
    axisTick: {
      lineStyle: {
        color: '#09F',
      },
    },
  },
  yAxis: {
    inverse: false,
    splitArea: { show: false },
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: {
      textStyle: {
        color: '#B7E1FF',
        fontSize: 10,
      },
    },
    splitLine: {
      lineStyle: {
        color: '#09F',
      },
    },
  },
  grid: {
    left: 50,
    top: 10,
    right: 10,
    bottom: 20,
  },
  tooltip: {
    trigger: 'item',
    textStyle: {
      color: '#B7E1FF',
      fontSize: 12,
    },
  },
  legend: {
    show: false,
    top: 'bottom',
    textStyle: {
      color: '#F00',
      fontSize: 10,
    },
    data: ['AUDIT分数1', 'AUDIT分数'],
  },
  series: [
    {
      name: 'AUDIT分数1',
      type: 'bar',
      stack: 'one',
      itemStyle: {
        normal: { color: themeColor[1] },
      },
      barWidth: 20,
      data: [2200, 2900, 3680, 2200, 2900, 3680, 2200, 2900, 3680, 2200, 2900, 3680],
    },
    {
      name: 'AUDIT分数',
      type: 'bar',
      stack: 'one',
      itemStyle: {
        normal: {
          color: '#F90',
          label: {
            show: true,
            position: 'insideTop',
            textStyle: {
              color: '#000',
              fontSize: 10,
            },
          },
        },
      },
      barWidth: 16,
      data: [1800, 1100, 320, 1800, 1100, 320, 1800, 1100, 320, 1800, 1100, 320],
    },
  ],
}
</script>

<template>
  <v-chart class="w-full h-full" :option="option" autoresize />
</template>
