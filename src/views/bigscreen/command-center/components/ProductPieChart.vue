<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'

const chartRef = ref<HTMLElement>()
let chart: echarts.ECharts | null = null

function generateData() {
  const productLegend = [
    ['轿车1', '轿车2', '轿车3', '轿车4', '轿车5', '轿车6', '轿车7', '轿车8', '轿车9'],
    ['SUV1', 'SUV2', 'SUV3', 'SUV4'],
    ['卡车1', '卡车2', '卡车3', '卡车4', '卡车5', '卡车6'],
  ]
  const productClassLegend = ['轿车', 'SUV', '卡车']
  const productClassColor = ['rgba(255,153,0,', 'rgba(153,204,102,', 'rgba(0,102,255,']
  const productClassData: { name: string; value: number }[] = []
  const productData: { name: string; value: number }[] = []
  const productColor: string[] = []

  for (let i = 0; i < productClassLegend.length; i++) {
    let total = 0
    for (let j = 0; j < productLegend[i].length; j++) {
      const n = Math.round(Math.random() * 100) + 1
      productData.push({ name: productLegend[i][j], value: n })
      total += n
    }
    for (let j = 0; j < productLegend[i].length; j++) {
      productColor.push(
        productClassColor[i] + (1.0 - productData[j].value / total).toFixed(2) + ')'
      )
    }
    productClassData.push({ name: productClassLegend[i], value: total })
  }

  return { productClassData, productData, productClassColor, productColor }
}

onMounted(() => {
  if (!chartRef.value) return
  chart = echarts.init(chartRef.value)

  const { productClassData, productData, productClassColor, productColor } = generateData()

  const option = {
    title: {
      text: '销售额',
      x: 'center',
      y: 'center',
      itemGap: 10,
      textStyle: {
        color: '#09F',
        fontWeight: 'normal',
        fontSize: 16,
      },
    },
    calculable: false,
    tooltip: {
      trigger: 'item',
      textStyle: {
        color: '#FFF',
        fontSize: 12,
      },
      formatter: '{a} <br/>{b} : {c} ({d}%)',
    },
    series: [
      {
        name: '类别',
        type: 'pie',
        selectedMode: 'single',
        radius: ['30%', '45%'],
        center: ['50%', '50%'],
        itemStyle: {
          color: (d: { dataIndex: number }) => productClassColor[d.dataIndex] + '1)',
          borderColor: '#032749',
        },
        label: {
          show: false,
        },
        labelLine: {
          show: false,
        },
        emphasis: {
          label: {
            show: true,
            color: '#B7E1FF',
            fontSize: 11,
            formatter: '{b}',
          },
        },
        data: productClassData,
      },
      {
        name: '车型',
        type: 'pie',
        radius: ['52%', '70%'],
        center: ['50%', '50%'],
        itemStyle: {
          color: (d: { dataIndex: number }) => productColor[d.dataIndex],
          borderColor: '#032749',
        },
        label: {
          show: false,
        },
        labelLine: {
          show: false,
        },
        emphasis: {
          label: {
            show: true,
            color: '#B7E1FF',
            fontSize: 11,
            formatter: '{b}',
          },
        },
        data: productData,
      },
    ],
  }

  chart.setOption(option)
})

onUnmounted(() => {
  chart?.dispose()
})
</script>

<template>
  <div ref="chartRef" class="w-full h-full" />
</template>
