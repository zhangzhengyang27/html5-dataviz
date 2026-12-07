<script setup lang="ts">
import { computed, ref } from 'vue'
import hotData from '../data/hot.json'

interface HotChild {
  name: string
  value: number
  children?: HotChild[]
}

interface HotItem {
  name: string
  children: HotChild[]
}

const allData = hotData as HotItem[]
const currentIndex = ref(0)

const catName = computed(() => allData[currentIndex.value]?.name ?? '')

const legendData = computed(() =>
  allData[currentIndex.value] ? allData[currentIndex.value].children.map((item) => item.name) : []
)

const seriesData = computed(() =>
  allData[currentIndex.value]
    ? allData[currentIndex.value].children.map((item) => ({
        name: item.name,
        value: item.value,
        children: item.children,
      }))
    : []
)

const option = computed(() => ({
  backgroundColor: 'transparent',
  legend: {
    top: '10%',
    icon: 'circle',
    textStyle: { color: '#b7e1ff', fontSize: 10 },
    data: legendData.value,
  },
  tooltip: {
    show: true,
    backgroundColor: 'rgba(10, 18, 40, 0.9)',
    borderColor: 'rgba(37, 125, 255, 0.3)',
    textStyle: { color: '#b7e1ff' },
    formatter: (arg: { data: { children: HotChild[] } }) => {
      const thirdCategory = arg.data.children as HotChild[]
      let total = 0
      thirdCategory.forEach((item) => {
        total += item.value
      })
      let retStr = ''
      thirdCategory.forEach((item) => {
        retStr += `${item.name}:${Math.round((item.value / total) * 100)}%<br/>`
      })
      return retStr
    },
  },
  series: [
    {
      type: 'pie',
      radius: '38%',
      center: ['50%', '60%'],
      data: seriesData.value,
      label: { show: false },
      emphasis: {
        label: { show: true, color: '#fff' },
        labelLine: { show: true, lineStyle: { color: 'rgba(37, 125, 255, 0.5)' } },
      },
      itemStyle: {
        borderColor: 'rgba(10, 18, 40, 0.8)',
        borderWidth: 2,
      },
    },
  ],
}))

function toLeft() {
  currentIndex.value--
  if (currentIndex.value < 0) {
    currentIndex.value = allData.length - 1
  }
}

function toRight() {
  currentIndex.value++
  if (currentIndex.value > allData.length - 1) {
    currentIndex.value = 0
  }
}
</script>

<template>
  <div class="relative w-full h-full">
    <div class="absolute top-2 right-4 z-10 flex items-center gap-3">
      <span
        class="cursor-pointer text-[#00d4ff] hover:text-[#00f2ff] text-lg transition-colors select-none"
        @click="toLeft"
      >
        ◀
      </span>
      <span class="text-[#b7e1ff] text-sm font-medium min-w-[60px] text-center">{{ catName }}</span>
      <span
        class="cursor-pointer text-[#00d4ff] hover:text-[#00f2ff] text-lg transition-colors select-none"
        @click="toRight"
      >
        ▶
      </span>
    </div>
    <v-chart class="w-full h-full" :option="option" autoresize />
  </div>
</template>
