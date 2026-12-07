<script setup lang="ts">
import { computed, ref } from 'vue'
import * as echarts from 'echarts'
import trendData from '../data/trend.json'

const showChoice = ref(false)
const choiceType = ref<'map' | 'seller' | 'commodity'>('map')
const titleFontSize = 14

const allData = trendData

const selectTypes = computed(() => {
  return allData.type.filter((item) => item.key !== choiceType.value)
})

const showTitle = computed(() => {
  return allData[choiceType.value].title
})

const option = computed(() => {
  const colorArr1 = [
    'rgba(0, 212, 255, 0.5)',
    'rgba(37, 125, 255, 0.5)',
    'rgba(0, 229, 160, 0.5)',
    'rgba(123, 47, 255, 0.5)',
    'rgba(255, 100, 50, 0.5)',
  ]
  const colorArr2 = [
    'rgba(0, 212, 255, 0)',
    'rgba(37, 125, 255, 0)',
    'rgba(0, 229, 160, 0)',
    'rgba(123, 47, 255, 0)',
    'rgba(255, 100, 50, 0)',
  ]

  const timeArr = allData.common.month
  const valueArr = allData[choiceType.value].data
  const seriesArr = valueArr.map((item, index) => ({
    name: item.name,
    type: 'line' as const,
    data: item.data.map((v) => Number(v)),
    stack: choiceType.value,
    areaStyle: {
      color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
        { offset: 0, color: colorArr1[index] },
        { offset: 1, color: colorArr2[index] },
      ]),
    },
    lineStyle: { width: 2 },
    smooth: true,
  }))

  const legendArr = valueArr.map((item) => item.name)

  return {
    backgroundColor: 'transparent',
    grid: {
      left: '3%',
      top: '30%',
      right: '4%',
      bottom: '1%',
      containLabel: true,
    },
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(10, 18, 40, 0.9)',
      borderColor: 'rgba(37, 125, 255, 0.3)',
      textStyle: { color: '#b7e1ff' },
    },
    legend: {
      left: 20,
      top: '10%',
      icon: 'circle',
      textStyle: {
        color: '#b7e1ff',
        fontSize: 10,
      },
      data: legendArr,
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: timeArr,
      axisLine: { lineStyle: { color: 'rgba(37, 125, 255, 0.3)' } },
      axisLabel: { color: '#b7e1ff', fontSize: 10 },
    },
    yAxis: {
      type: 'value',
      axisLine: { lineStyle: { color: 'rgba(37, 125, 255, 0.3)' } },
      axisLabel: { color: '#b7e1ff', fontSize: 10 },
      splitLine: { lineStyle: { color: 'rgba(37, 125, 255, 0.1)' } },
    },
    series: seriesArr,
  }
})

function handleSelect(key: 'map' | 'seller' | 'commodity') {
  choiceType.value = key
  showChoice.value = false
}
</script>

<template>
  <div class="relative w-full h-full">
    <div class="absolute top-2 left-4 z-10 flex items-center gap-2">
      <span class="text-white text-sm font-medium">{{ showTitle }}</span>
      <span
        class="cursor-pointer text-[#00d4ff] hover:text-[#00f2ff] transition-colors"
        :style="{ fontSize: titleFontSize + 'px' }"
        @click="showChoice = !showChoice"
      >
        ▼
      </span>
      <div
        v-show="showChoice"
        class="absolute top-6 left-0 bg-[#0a1228] border border-[rgba(37,125,255,0.3)] rounded z-20 overflow-hidden"
      >
        <div
          v-for="item in selectTypes"
          :key="item.key"
          class="px-4 py-2 text-sm text-[#b7e1ff] hover:bg-[rgba(37,125,255,0.2)] cursor-pointer transition-colors"
          @click="handleSelect(item.key as 'map' | 'seller' | 'commodity')"
        >
          {{ item.text }}
        </div>
      </div>
    </div>
    <v-chart class="w-full h-full" :option="option" autoresize />
  </div>
</template>
