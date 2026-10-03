<script setup lang="ts">
import { computed } from 'vue'
import * as echarts from 'echarts'

const props = defineProps<{
  value: number
}>()

const chartOption = computed<echarts.EChartsCoreOption>(() => ({
  series: [
    {
      type: 'gauge',
      startAngle: 220,
      endAngle: -40,
      min: 0,
      max: 100,
      radius: '90%',
      center: ['50%', '55%'],
      splitNumber: 5,
      itemStyle: {
        color: '#00d4ff',
        shadowColor: 'rgba(0, 212, 255, 0.45)',
        shadowBlur: 10,
      },
      progress: {
        show: true,
        roundCap: true,
        width: 12,
      },
      pointer: {
        icon: 'path://M12.8,0.7l12,40.1H0.7L12.8,0.7z',
        length: '55%',
        width: 6,
        offsetCenter: [0, '5%'],
        itemStyle: { color: '#00d4ff' },
      },
      axisLine: {
        roundCap: true,
        lineStyle: { width: 12, color: [[1, 'rgba(0, 132, 255, 0.2)']] },
      },
      axisTick: { splitNumber: 2, lineStyle: { width: 1, color: '#999' } },
      splitLine: { length: 8, lineStyle: { width: 2, color: '#999' } },
      axisLabel: { distance: 12, color: '#a8d8ff', fontSize: 10 },
      title: { show: false },
      detail: {
        valueAnimation: true,
        fontSize: 24,
        fontWeight: 'bold',
        color: '#00d4ff',
        offsetCenter: [0, '35%'],
        formatter: '{value}%',
      },
      data: [{ value: props.value }],
    },
  ],
}))
</script>

<template>
  <v-chart class="w-full h-full" :option="chartOption" autoresize />
</template>
