<!--
  Chart1 - 发电汇总 (PictorialBar + Pie)
  对齐源项目: chart1.tsx
-->
<template>
  <div class="chart1-wrapper">
    <div class="chart1-stats">
      <span class="chart1-stats-title">总发电量</span>
      <span class="chart1-stats-number">{{ displayNumber }}</span>
    </div>
    <div class="chart1-bar-area">
      <v-chart :option="barOption" autoresize />
    </div>
    <div class="chart1-pie-area">
      <v-chart :option="pieOption" autoresize />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, inject, watch, computed } from 'vue'
import type { Ref } from 'vue'
import VChart from 'vue-echarts'
import type { CityData } from '../ScDatavDemo2Page.vue'
import { use } from 'echarts/core'
import { BarChart, PictorialBarChart, PieChart } from 'echarts/charts'
import { GridComponent, TooltipComponent, GraphicComponent } from 'echarts/components'
import { LegacyGridContainLabel } from 'echarts/features'
import { CanvasRenderer } from 'echarts/renderers'

use([
  BarChart,
  PictorialBarChart,
  PieChart,
  GridComponent,
  TooltipComponent,
  GraphicComponent,
  LegacyGridContainLabel,
  CanvasRenderer,
])

const selectedCity = inject<Ref<string>>('selectedCity', ref('四川省'))
const cityData = inject<Ref<Record<string, CityData>>>('cityData', ref({}))

const displayNumber = ref('0.00')

// 数字动画
let animId = 0
const startNumberAnimation = (target: number) => {
  cancelAnimationFrame(animId)
  const start = performance.now()
  const duration = 1000
  const tick = () => {
    const elapsed = performance.now() - start
    const progress = Math.min(elapsed / duration, 1)
    const eased = 1 - Math.pow(1 - progress, 3)
    displayNumber.value = (target * eased).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
    if (progress < 1) animId = requestAnimationFrame(tick)
  }
  animId = requestAnimationFrame(tick)
}

const getCurrentData = () => {
  return cityData.value[selectedCity.value] || cityData.value['四川省'] || null
}

onMounted(() => {
  const data = getCurrentData()
  if (data) startNumberAnimation(data.总发电量)
})
onUnmounted(() => cancelAnimationFrame(animId))

const color = ['#bdcfff', '#b693e2', '#91cfd4', '#3061DB']

const trafficWay = [
  { name: '第一季度', value: 20 },
  { name: '第二季度', value: 10 },
  { name: '第三季度', value: 30 },
  { name: '第四季度', value: 40 },
]

const pieData = trafficWay.reduce<
  Array<{
    value: number
    name: string
    itemStyle: Record<string, unknown>
    label?: { show: boolean }
  }>
>((pre, cur, i) => {
  pre.push(
    {
      value: cur.value,
      name: cur.name,
      itemStyle: { borderRadius: 10, shadowBlur: 10, color: color[i], shadowColor: color[i] },
    },
    {
      value: 2,
      name: '',
      label: { show: false },
      itemStyle: { color: 'rgba(0, 0, 0, 0)', borderColor: 'rgba(0, 0, 0, 0)', borderWidth: 0 },
    }
  )
  return pre
}, [])

const list = ref([
  { name: '累计增长率', value: 36 },
  { name: '同比增长率', value: 25 },
])
const yName = computed(() => list.value.map((item) => item.name))
const xData = computed(() => list.value.map((item) => item.value))
const barWidth = 8

const barOption = ref({
  grid: { containLabel: true, top: 16, left: 0, bottom: 0 },
  xAxis: {
    splitLine: { show: false },
    axisLabel: { show: false },
    axisTick: { show: false },
    axisLine: { show: false },
  },
  yAxis: {
    gridIndex: 0,
    inverse: true,
    position: 'right',
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: { margin: 10, fontSize: 14, color: '#fff' },
    data: yName.value,
  },
  series: [
    {
      type: 'bar',
      barWidth,
      legendHoverLink: false,
      silent: true,
      itemStyle: {
        color: {
          type: 'linear',
          x: 0,
          y: 0,
          x2: 1,
          y2: 0,
          colorStops: [
            { offset: 0, color: '#000000' },
            { offset: 1, color: '#3061DB' },
          ],
        },
      },
      data: list.value,
      z: 1,
      animationEasing: 'elasticOut',
    },
    {
      type: 'pictorialBar',
      animationDuration: 0,
      symbolRepeat: 'fixed',
      symbolMargin: '20%',
      symbol: 'rect',
      symbolSize: barWidth,
      itemStyle: { color: '#83848d' },
      label: {
        show: true,
        position: 'right',
        distance: 90,
        color: '#3061DB',
        fontSize: 14,
        formatter: '{c}%',
      },
      data: xData.value,
      z: 0,
      animationEasing: 'elasticOut',
    },
    {
      type: 'pictorialBar',
      itemStyle: { color: '#000' },
      symbolRepeat: 'fixed',
      symbolMargin: barWidth / 2,
      symbol: 'rect',
      symbolClip: true,
      symbolSize: [2, barWidth],
      symbolPosition: 'start',
      symbolOffset: [0, 0],
      data: list.value,
      z: 2,
      animationEasing: 'elasticOut',
    },
  ],
})

watch(selectedCity, () => {
  const data = getCurrentData()
  if (!data) return
  startNumberAnimation(data.总发电量)
  list.value = [
    { name: '累计增长率', value: data.累计增长率 },
    { name: '同比增长率', value: data.同比增长率 },
  ]
})

const pieOption = {
  color: color[0],
  tooltip: { show: false },
  graphic: {
    elements: [
      {
        type: 'image',
        style: {
          image:
            'data:image/svg+xml;base64,PHN2ZyBjbGFzcz0iaWNvbiIgdmlld0JveD0iMCAwIDEwMjQgMTAyNCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cGF0aCBkPSJNMTkyIDIzMC43ODRMNTQ0LjE5MiAxMjggODk2IDIzMC43ODR2MjEwLjc1MmE1MTQuNjI0IDUxNC42MjQgMCAwIDEtMzUyIDQ4OC4yNTYgNTE0LjY4OCA1MTQuNjg4IDAgMCAxLTM1Mi00ODguMzJWMjMwLjc4NHoiIGZpbGw9IiNiZGNmZmYiLz48cGF0aCBkPSJNMTI4IDQ0MS40NzJWMjMwLjc4NHEwLTUuMTIuODMyLTEwLjI0dDIuNDMyLTkuOTg0cTEuNjY0LTQuOTI4IDQuMDMyLTkuNDcyIDIuNDMyLTQuNjA4IDUuNTA0LTguNzA0IDMuMDcyLTQuMTYgNi43ODQtNy42OCAzLjcxMi0zLjU4NCA4LTYuNTI4IDQuMjI0LTIuOTQ0IDguODk2LTUuMTIgNC42MDgtMi4yNCA5LjYtMy43MTJMNTI2LjIwOCA2Ni41NnExNy45Mi01LjI0OCAzNS45MDQgMEw5MTMuOTIgMTY5LjM0NHE0Ljk5MiAxLjQ3MiA5LjYgMy42NDggNC42NzIgMi4yNCA4Ljk2IDUuMTIgNC4yMjQgMy4wMDggNy45MzYgNi41OTIgMy43MTIgMy41ODQgNi43ODQgNy42OCAzLjA3MiA0LjE2IDUuNTA0IDguNzA0IDIuMzY4IDQuNTQ0IDQuMDMyIDkuNDcyIDEuNiA0Ljg2NCAyLjQzMiA5Ljk4NC44MzIgNS4xMi44MzIgMTAuMjR2MjEwLjc1MnEwIDE4Ni44OC0xMDkuMjQ4IDMzOC4zNjgtMTA5LjI0OCAxNTEuNTUyLTI4Ni40NjQgMjEwLjU2LTkuODU2IDMuMzI4LTIwLjIyNCAzLjMyOHQtMjAuMjI0LTMuMjY0cS0xNzcuMjgtNTkuMDcyLTI4Ni41OTItMjEwLjYyNFExMjggNjI4LjI4OCAxMjggNDQxLjQ3MnptMTI4IDBxMCAxNDUuNTM2IDg1LjEyIDI2My41NTIgODUuMTIgMTE4LjA4IDIyMy4xNjggMTY0LjAzMmwtMjAuMjI0IDYwLjczNi0yMC4yMjQtNjAuNzM2cTEzNy45ODQtNDUuOTUyIDIyMy4xMDQtMTYzLjk2OFE4MzIgNTg3LjAwOCA4MzIgNDQxLjUzNlYyMzAuNzg0aDY0bC0xNy45MiA2MS40NEw1MjYuMjA4IDE4OS40NGwxNy45Mi02MS40NCAxNy45MiA2MS40NEwyMDkuOTIgMjkyLjIyNCAxOTIgMjMwLjc4NGg2NHYyMTAuNjg4eiIgZmlsbD0iI2JkY2ZmZiIvPjxwYXRoIGQ9Ik00ODMuNTIgMzU3LjU2OGgxNzZMNTUyIDQ5NC41MjhoMTQ2LjYyNEw0NjQgNzQ4LjY3Mmw0OC44OTYtMTg1Ljc5MmgtMTM2Ljk2TDQ4My41MiAzNTcuNTA0eiIgZmlsbD0iI0ZGRiIvPjwvc3ZnPg==',
          width: 36,
          height: 36,
        },
        left: 'center',
        top: 'middle',
      },
    ],
  },
  series: [
    {
      name: '',
      type: 'pie',
      center: ['50%', '50%'],
      radius: [35, 45],
      label: {
        alignTo: 'edge',
        formatter: '{name|{b}}\n{val|{c} %}',
        minMargin: 5,
        edgeDistance: 10,
        lineHeight: 15,
        color: 'rgba(255,255,255,0.8)',
        rich: { val: { fontSize: 10, color: '#999' } },
      },
      labelLine: { length: 15, length2: 0, maxSurfaceAngle: 80 },
      data: pieData,
    },
  ],
}
</script>

<style scoped>
.chart1-wrapper {
  width: 100%;
  height: 100%;
  display: grid;
  grid-template-columns: repeat(1, minmax(0, 1fr));
  grid-template-rows: 10% 35% repeat(1, minmax(0, 1fr));
}

.chart1-stats {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.chart1-stats-title {
  font-size: 18px;
  color: rgba(255, 255, 255, 0.7);
}

.chart1-stats-number {
  font-size: 28px;
  font-weight: 600;
  color: #3061db;
}
.chart1-stats-number::after {
  content: '亿千瓦时';
  font-size: 12px;
  color: rgba(255, 255, 255, 0.7);
  font-weight: normal;
  margin-left: 4px;
}

.chart1-bar-area,
.chart1-pie-area {
  width: 100%;
  height: 100%;
}
</style>
