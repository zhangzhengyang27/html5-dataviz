<script setup lang="ts">
import { computed, ref } from 'vue'
import * as echarts from 'echarts'
import { useIntervalUpdate } from '@/composables/useIntervalUpdate'
import stockData from '../data/stock.json'

interface StockItem {
  name: string
  stock: number
  sales: number
}

const allData = stockData as StockItem[]
const currentIndex = ref(0)

const centerArr: [string, string][] = [
  ['18%', '40%'],
  ['50%', '40%'],
  ['82%', '40%'],
  ['34%', '75%'],
  ['66%', '75%'],
]

const colorArr = [
  ['#00d4ff', '#257dff'],
  ['#00e5a0', '#33b734'],
  ['#ff9f00', '#ff5f00'],
  ['#7b2fff', '#ab6ee5'],
  ['#00f2ff', '#00b4ff'],
]

const option = computed(() => {
  const start = currentIndex.value * 5
  const end = (currentIndex.value + 1) * 5
  const showData = allData.slice(start, end)

  const seriesArr = showData.map((item, index) => ({
    type: 'pie' as const,
    center: centerArr[index],
    hoverAnimation: false,
    labelLine: { show: false },
    label: {
      position: 'center' as const,
      color: colorArr[index][0],
      fontSize: 10,
      formatter: `{name|${item.name}}\n{val|${item.sales}}`,
      rich: {
        name: {
          fontSize: 10,
          color: '#b7e1ff',
          lineHeight: 20,
        },
        val: {
          fontSize: 14,
          fontWeight: 'bold',
          color: colorArr[index][0],
        },
      },
    },
    data: [
      {
        value: item.sales,
        itemStyle: {
          color: new echarts.graphic.LinearGradient(0, 1, 0, 0, [
            { offset: 0, color: colorArr[index][0] },
            { offset: 1, color: colorArr[index][1] },
          ]),
        },
      },
      {
        value: item.stock,
        itemStyle: {
          color: 'rgba(37, 125, 255, 0.1)',
        },
      },
    ],
    radius: ['32%', '41%'],
  }))

  return {
    backgroundColor: 'transparent',
    series: seriesArr,
  }
})

const { pause, resume } = useIntervalUpdate(
  () => {
    currentIndex.value++
    if (currentIndex.value > 1) {
      currentIndex.value = 0
    }
  },
  5000,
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
