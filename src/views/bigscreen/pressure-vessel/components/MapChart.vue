<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'

const chartRef = ref<HTMLDivElement | null>(null)
let chartInstance: echarts.ECharts | null = null
let handleResize: (() => void) | null = null

// 在顶层注册 onUnmounted，避免 async setup 中的生命周期警告
onUnmounted(() => {
  if (handleResize) window.removeEventListener('resize', handleResize)
  chartInstance?.dispose()
  chartInstance = null
})

const geoCoordMap: Record<string, [number, number]> = {
  合肥市: [117.37, 31.786],
  六安市: [116.27, 31.786],
  滁州市: [118.07, 32.486],
  蚌埠市: [117.27, 33.086],
  淮南市: [116.67, 32.786],
  宿州市: [117.77, 33.486],
  淮北市: [116.67, 33.686],
  亳州市: [116.27, 33.386],
  阜阳市: [115.57, 32.986],
  安庆市: [116.47, 30.486],
  池州市: [117.47, 30.386],
  黄山市: [118.17, 29.886],
  宣城市: [119.27, 30.916],
  芜湖市: [118.17, 31.186],
  马鞍山市: [118.47, 31.616],
  铜陵市: [117.87, 30.956],
}

const data = [
  { name: '合肥市', value: 40506 },
  { name: '宣城市', value: 16036 },
  { name: '芜湖市', value: 15755 },
  { name: '滁州市', value: 15159 },
  { name: '淮南市', value: 14449 },
  { name: '马鞍山市', value: 13480 },
  { name: '铜陵市', value: 13183 },
  { name: '阜阳市', value: 13146 },
  { name: '安庆市', value: 11481 },
  { name: '蚌埠市', value: 10727 },
  { name: '淮北市', value: 10610 },
  { name: '六安市', value: 8431 },
  { name: '黄山市', value: 8056 },
  { name: '池州市', value: 7891 },
  { name: '宿州市', value: 6113 },
  { name: '亳州市', value: 3658 },
]

const max = 50000
const min = 10
const maxSize4Pin = 100
const minSize4Pin = 20

function convertData(data: Array<{ name: string; value: number }>) {
  const res: Array<{ name: string; value: [number, number, number] }> = []
  for (let i = 0; i < data.length; i++) {
    const geoCoord = geoCoordMap[data[i].name]
    if (geoCoord) {
      res.push({
        name: data[i].name,
        value: [geoCoord[0], geoCoord[1], data[i].value],
      })
    }
  }
  return res
}

onMounted(async () => {
  if (!chartRef.value) return

  // 注册中国地图
  const chinaGeoJson = await import('@/assets/geo/china.json')
  echarts.registerMap('china', chinaGeoJson.default as Parameters<typeof echarts.registerMap>[1])

  chartInstance = echarts.init(chartRef.value)

  // 使用中国地图简化版（因为没有完整的geoJson，使用散点图模拟）
  const option: echarts.EChartsCoreOption = {
    tooltip: {
      trigger: 'item',
      formatter: (params: unknown) => {
        const p = params as { name: string; value: number | [number, number, number] }
        const sum = data.reduce((acc, item) => acc + item.value, 0)
        let value: number
        if (Array.isArray(p.value)) {
          value = p.value[2]
        } else {
          value = p.value
        }
        return `${p.name} : ${value}<br>占比：${((value / sum) * 100).toFixed(2)}%，总数:${sum}`
      },
    },
    geo: {
      map: 'china',
      roam: true,
      itemStyle: {
        areaColor: '#031525',
        borderColor: '#3fdaff',
        borderWidth: 1,
      },
      emphasis: {
        itemStyle: { areaColor: '#2B91B7' },
      },
    },
    series: [
      {
        name: 'light',
        type: 'scatter',
        coordinateSystem: 'geo',
        data: convertData(data),
        symbolSize: (val: [number, number, number]) => val[2] / 1000,
        label: {
          show: true,
          formatter: '{b}',
          position: 'right',
        },
        itemStyle: { color: '#F4E925' },
      },
      {
        type: 'map',
        map: 'china',
        geoIndex: 0,
        label: { show: false },
        itemStyle: {
          areaColor: '#031525',
          borderColor: '#FFFFFF',
        },
        emphasis: {
          itemStyle: { areaColor: '#2B91B7' },
        },
        data,
      },
      {
        name: 'Top 5',
        type: 'effectScatter',
        coordinateSystem: 'geo',
        data: convertData(data.sort((a, b) => b.value - a.value).slice(0, 5)),
        symbolSize: (val: [number, number, number]) => val[2] / 1000,
        showEffectOn: 'render',
        rippleEffect: { brushType: 'stroke' },
        hoverAnimation: true,
        label: {
          show: true,
          formatter: '{b}',
          position: 'right',
        },
        itemStyle: {
          color: '#F4E925',
          shadowBlur: 30,
          shadowColor: '#05C3F9',
        },
        zlevel: 1,
      },
      {
        name: '点',
        type: 'scatter',
        coordinateSystem: 'geo',
        symbol: 'pin',
        symbolSize: (val: [number, number, number]) => {
          const a = (maxSize4Pin - minSize4Pin) / (max - min)
          return a * val[2] + minSize4Pin
        },
        label: {
          show: true,
          textStyle: { color: '#fff', fontSize: 9 },
        },
        itemStyle: { color: '#F62157' },
        zlevel: 6,
        data: convertData(data),
      },
    ],
  }

  chartInstance.setOption(option)

  handleResize = () => chartInstance?.resize()
  window.addEventListener('resize', handleResize)
})
</script>

<template>
  <div ref="chartRef" class="w-full h-full" />
</template>
