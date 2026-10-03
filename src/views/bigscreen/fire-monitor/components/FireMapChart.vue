<template>
  <div ref="chartRef" class="w-full h-full"></div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'

const chartRef = ref<HTMLElement | null>(null)
let chartInstance: echarts.ECharts | null = null

// 城市数据
const cityData = [
  { name: '北京', value: 79 },
  { name: '上海', value: 25 },
  { name: '广州', value: 38 },
  { name: '深圳', value: 41 },
  { name: '成都', value: 58 },
  { name: '杭州', value: 84 },
  { name: '武汉', value: 273 },
  { name: '西安', value: 61 },
  { name: '重庆', value: 66 },
  { name: '南京', value: 67 },
  { name: '天津', value: 105 },
  { name: '苏州', value: 50 },
  { name: '郑州', value: 113 },
  { name: '长沙', value: 175 },
  { name: '青岛', value: 18 },
  { name: '大连', value: 47 },
  { name: '厦门', value: 26 },
  { name: '宁波', value: 33 },
  { name: '无锡', value: 71 },
  { name: '济南', value: 92 },
  { name: '哈尔滨', value: 114 },
  { name: '沈阳', value: 50 },
  { name: '长春', value: 51 },
  { name: '石家庄', value: 147 },
  { name: '太原', value: 39 },
  { name: '合肥', value: 229 },
  { name: '南昌', value: 54 },
  { name: '福州', value: 29 },
  { name: '昆明', value: 39 },
  { name: '贵阳', value: 71 },
]

const initChart = () => {
  if (!chartRef.value) return

  chartInstance = echarts.init(chartRef.value)

  const option: echarts.EChartsCoreOption = {
    tooltip: {
      trigger: 'item',
    },
    geo: {
      map: 'china',
      label: {
        emphasis: { show: false },
      },
      roam: false,
      itemStyle: {
        normal: {
          areaColor: '#4c60ff',
          borderColor: '#000f4c',
        },
        emphasis: {
          areaColor: '#293fff',
        },
      },
    },
    series: [
      {
        name: '报警数量',
        type: 'scatter',
        coordinateSystem: 'geo',
        data: cityData.map((item) => ({
          name: item.name,
          value: [item.value, item.value],
        })),
        symbolSize: (val: number[]) => (val[2] || 10) / 20,
        label: {
          normal: {
            formatter: '{b}',
            position: 'right',
            show: false,
          },
          emphasis: { show: true },
        },
        itemStyle: {
          normal: { color: '#ecf500' },
        },
      },
      {
        name: 'Top 5',
        type: 'effectScatter',
        coordinateSystem: 'geo',
        data: cityData
          .sort((a, b) => b.value - a.value)
          .slice(0, 5)
          .map((item) => ({
            name: item.name,
            value: [item.value, item.value],
          })),
        symbolSize: (val: number[]) => (val[2] || 10) / 10,
        showEffectOn: 'render',
        rippleEffect: { brushType: 'stroke' },
        hoverAnimation: true,
        itemStyle: {
          normal: {
            color: '#f75749',
            shadowBlur: 10,
            shadowColor: '#333',
          },
        },
        zlevel: 1,
      },
    ],
  }

  chartInstance.setOption(option)
}

const handleResize = () => {
  chartInstance?.resize()
}

onMounted(async () => {
  // 注册中国地图
  const chinaGeoJson = await import('@/assets/geo/china.json')
  echarts.registerMap('china', chinaGeoJson.default as Parameters<typeof echarts.registerMap>[1])

  initChart()
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  chartInstance?.dispose()
})
</script>
