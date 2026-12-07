<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'

const chartRef = ref<HTMLDivElement | null>(null)
let chartInstance: echarts.ECharts | null = null
let handleResize: (() => void) | null = null

onMounted(() => {
  setTimeout(() => {
    if (!chartRef.value) return
    chartInstance = echarts.init(chartRef.value)

    const option: echarts.EChartsCoreOption = {
      legend: {
        orient: 'horizontal',
        x: 'center',
        y: 'bottom',
        backgroundColor: 'rgba(0,0,0,0)',
        borderColor: '#ccc',
        borderWidth: 0,
        padding: 5,
        itemGap: 10,
        itemWidth: 20,
        itemHeight: 14,
        textStyle: {
          color: '#fff',
          fontSize: 14,
        },
      },
      title: {
        text: '30%',
        left: 'center',
        top: '46.5%',
        textStyle: {
          fontSize: 16,
          // 原 demo 浅底深字未适配，深色底上近不可见（2026-12 审计修正）
          color: '#d3d6dd',
          fontStyle: 'normal',
          fontWeight: '400',
          fontFamily: 'PingFangSC-Regular,PingFang SC;',
        },
      },
      color: ['#7eacea', '#e15777', '#95ea71', '#ea9b4f', '#7577df', '#be72d8', '#fff'],
      tooltip: {
        trigger: 'item',
        formatter: '{a} <br/>{b} : {c} ({d}%)',
      },
      series: [
        {
          name: '统计',
          type: 'pie',
          radius: [30, 110],
          center: ['50%', '50%'],
          roseType: 'radius',
          label: {
            show: true,
            formatter: '{d}%',
          },
          emphasis: {
            label: {
              show: true,
            },
          },
          data: [
            { value: 25, name: '上海' },
            { value: 20, name: '北京' },
            { value: 15, name: '广州' },
            { value: 10, name: '深圳' },
            { value: 8, name: '未知' },
            { value: 3, name: 'rose6' },
          ],
        },
        {
          name: '居中占位',
          type: 'pie',
          silent: true,
          center: ['50%', '50%'],
          radius: 30,
          hoverAnimation: false,
          label: {
            show: false,
            position: 'center',
          },
          data: [{ value: 1, name: '榜首' }],
          itemStyle: {
            normal: {
              color: '#fff',
              shadowColor: 'rgba(0, 0, 0, 0.5)',
              shadowBlur: 10,
            },
          },
        },
      ],
    }

    chartInstance.setOption(option)

    handleResize = () => chartInstance?.resize()
    window.addEventListener('resize', handleResize)
  }, 100)
})

onUnmounted(() => {
  if (handleResize) {
    window.removeEventListener('resize', handleResize)
  }
  chartInstance?.dispose()
  chartInstance = null
})
</script>

<template>
  <div ref="chartRef" class="w-full h-full" />
</template>
