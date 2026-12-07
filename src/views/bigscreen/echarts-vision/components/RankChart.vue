<script setup lang="ts">
import { computed, ref } from 'vue'
import * as echarts from 'echarts'
import { useIntervalUpdate } from '@/composables/useIntervalUpdate'
import rankData from '../data/rank.json'

interface RankItem {
  name: string
  value: number
}

const allData = [...(rankData as RankItem[])].sort((a, b) => b.value - a.value)
const startValue = ref(0)
const endValue = ref(9)

const colorArr = [
  ['#00d4ff', '#257dff'],
  ['#00e5a0', '#33b734'],
  ['#7b2fff', '#ab6ee5'],
]

const option = computed(() => {
  const provinceArr = allData.map((item) => item.name)
  const valueArr = allData.map((item) => item.value)

  return {
    backgroundColor: 'transparent',
    grid: {
      top: '10%',
      left: '5%',
      right: '5%',
      bottom: '5%',
      containLabel: true,
    },
    tooltip: {
      show: true,
      backgroundColor: 'rgba(10, 18, 40, 0.9)',
      borderColor: 'rgba(37, 125, 255, 0.3)',
      textStyle: { color: '#b7e1ff' },
    },
    xAxis: {
      type: 'category',
      data: provinceArr,
      axisLine: { lineStyle: { color: 'rgba(37, 125, 255, 0.3)' } },
      axisLabel: { color: '#b7e1ff', fontSize: 10 },
    },
    yAxis: {
      type: 'value',
      axisLine: { lineStyle: { color: 'rgba(37, 125, 255, 0.3)' } },
      axisLabel: { color: '#b7e1ff', fontSize: 10 },
      splitLine: { lineStyle: { color: 'rgba(37, 125, 255, 0.1)' } },
    },
    dataZoom: {
      show: false,
      startValue: startValue.value,
      endValue: endValue.value,
    },
    series: [
      {
        type: 'bar',
        barWidth: 18,
        data: valueArr,
        itemStyle: {
          borderRadius: [4, 4, 0, 0],
          color: (arg: { value: number }) => {
            let targetColorArr = colorArr[2]
            if (arg.value > 300) {
              targetColorArr = colorArr[0]
            } else if (arg.value > 200) {
              targetColorArr = colorArr[1]
            }
            return new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: targetColorArr[0] },
              { offset: 1, color: targetColorArr[1] },
            ])
          },
        },
      },
    ],
  }
})

const { pause, resume } = useIntervalUpdate(
  () => {
    startValue.value++
    endValue.value++
    if (endValue.value > allData.length - 1) {
      startValue.value = 0
      endValue.value = 9
    }
  },
  2000,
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
