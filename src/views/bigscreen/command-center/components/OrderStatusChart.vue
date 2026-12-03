<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'

const chartRef = ref<HTMLElement>()
let chart: echarts.ECharts | null = null

const themeColor = ['#F35331', '#2499F8', '#3DF098', '#33B734']

function generateData() {
  const yearPlanData: number[] = []
  const yearOrderData: number[] = []
  const differenceData: number[] = []
  const visibityData: number[] = []
  const xAxisData: string[] = []

  for (let i = 0; i < 12; i++) {
    const plan = Math.round(Math.random() * 900) + 100
    const order = Math.round(Math.random() * plan)
    yearPlanData.push(plan)
    yearOrderData.push(order)
    differenceData.push(plan - order)
    visibityData.push(order)
    xAxisData.push(`${i + 1}月`)
  }

  return { yearPlanData, yearOrderData, differenceData, visibityData, xAxisData }
}

function getOption() {
  const { yearPlanData, yearOrderData, differenceData, visibityData, xAxisData } = generateData()

  return {
    title: { show: false },
    tooltip: {
      trigger: 'axis',
      formatter: function (params: Array<{ name: string; seriesName: string; value: number }>) {
        return (
          params[0].name +
          '<br/>' +
          params[0].seriesName +
          ' : ' +
          params[0].value +
          '<br/>' +
          params[1].seriesName +
          ' : ' +
          params[1].value +
          '<br/>完成率：' +
          (params[0].value > 0 ? ((params[1].value / params[0].value) * 100).toFixed(2) + '%' : '-')
        )
      },
      textStyle: {
        color: '#FFF',
        fontSize: 12,
      },
    },
    legend: {
      top: 'top',
      textStyle: {
        color: '#B7E2FF',
        fontSize: 12,
      },
      data: ['计划生产', '已接订单'],
    },
    xAxis: {
      data: xAxisData,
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
      top: 30,
      right: 10,
      bottom: 20,
    },
    series: [
      {
        name: '计划生产',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        showAllSymbol: true,
        color: themeColor[1],
        data: yearPlanData,
      },
      {
        name: '已接订单',
        type: 'line',
        smooth: true,
        symbol: 'circle',
        symbolSize: 6,
        showAllSymbol: true,
        color: '#F90',
        itemStyle: {
          lineStyle: {
            width: 2,
          },
        },
        data: yearOrderData,
      },
      {
        name: '不可见',
        type: 'bar',
        stack: '1',
        barWidth: 1,
        itemStyle: {
          color: 'rgba(0,0,0,0)',
        },
        data: visibityData,
      },
      {
        name: '变化',
        type: 'bar',
        stack: '1',
        barWidth: 1,
        color: '#B7E1FF',
        data: differenceData,
      },
    ],
  }
}

onMounted(() => {
  if (!chartRef.value) return
  chart = echarts.init(chartRef.value)
  chart.setOption(getOption())
})

onUnmounted(() => {
  chart?.dispose()
})
</script>

<template>
  <div ref="chartRef" class="w-full h-full" />
</template>
