<script setup lang="ts">
import { computed, ref } from 'vue'
import * as echarts from 'echarts'
import { useIntervalUpdate } from '@/composables/useIntervalUpdate'
import sellerData from '../data/seller.json'

interface SellerItem {
  name: string
  value: number
}

const allData = [...(sellerData as SellerItem[])].sort((a, b) => a.value - b.value)
const totalPage = Math.ceil(allData.length / 5)
const currentPage = ref(1)

const option = computed(() => {
  const start = (currentPage.value - 1) * 5
  const end = currentPage.value * 5
  const showData = allData.slice(start, end)
  const sellerNames = showData.map((item) => item.name)
  const sellerValues = showData.map((item) => item.value)

  return {
    backgroundColor: 'transparent',
    grid: {
      top: '15%',
      left: '3%',
      right: '6%',
      bottom: '3%',
      containLabel: true,
    },
    xAxis: {
      type: 'value',
      axisLine: { lineStyle: { color: 'rgba(37, 125, 255, 0.3)' } },
      axisLabel: { color: '#b7e1ff', fontSize: 10 },
      splitLine: { lineStyle: { color: 'rgba(37, 125, 255, 0.1)' } },
    },
    yAxis: {
      type: 'category',
      data: sellerNames,
      axisLine: { lineStyle: { color: 'rgba(37, 125, 255, 0.3)' } },
      axisLabel: { color: '#b7e1ff', fontSize: 10 },
    },
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(10, 18, 40, 0.9)',
      borderColor: 'rgba(37, 125, 255, 0.3)',
      textStyle: { color: '#b7e1ff' },
      axisPointer: {
        type: 'line',
        z: 0,
        lineStyle: { color: 'rgba(37, 125, 255, 0.3)' },
      },
    },
    series: [
      {
        type: 'bar',
        barWidth: 14,
        data: sellerValues,
        label: {
          show: true,
          position: 'right',
          textStyle: { color: '#b7e1ff' },
        },
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
            { offset: 0, color: '#257dff' },
            { offset: 1, color: '#00d4ff' },
          ]),
          borderRadius: [0, 4, 4, 0],
        },
      },
    ],
  }
})

const { pause, resume } = useIntervalUpdate(
  () => {
    currentPage.value++
    if (currentPage.value > totalPage) {
      currentPage.value = 1
    }
  },
  3000,
  true,
  false
)
</script>

<template>
  <v-chart
    class="w-full h-full"
    :option="option"
    autoresize
    @mouseover="pause"
    @mouseout="resume"
  />
</template>
