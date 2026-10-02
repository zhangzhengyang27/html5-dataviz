<script setup lang="ts">
import { computed } from 'vue'
import type { EChartsOption } from 'echarts'
import DatavPanel from '@/components/datav/DatavPanel.vue'
import DatavBorderBox from '@/components/datav/DatavBorderBox.vue'

const createOptions = (title: string, value: string, values: number[]): EChartsOption => ({
  backgroundColor: 'transparent',
  title: [
    {
      text: title,
      textStyle: { color: '#9e9e9e', fontSize: 14 },
      top: 10,
      left: 'center',
    },
    {
      text: value,
      textStyle: { color: '#d3d6dd', fontSize: 18, fontWeight: 600 },
      top: '43%',
      left: 'center',
    },
  ],
  tooltip: {
    trigger: 'item',
    backgroundColor: 'rgba(19, 25, 47, 0.9)',
    borderColor: 'rgba(37, 125, 255, 0.3)',
    textStyle: { color: '#d3d6dd' },
    formatter: '{a} <br/>{b}: {c} ({d}%)',
  },
  series: [
    {
      name: title,
      type: 'pie',
      radius: ['65%', '80%'],
      avoidLabelOverlap: false,
      center: ['50%', '55%'],
      label: { show: false, position: 'center' },
      emphasis: {
        label: { show: true, fontSize: 24, fontWeight: 'bold', color: '#fff' },
      },
      labelLine: { show: false },
      data: [
        { value: values[0], name: '数据', itemStyle: { color: '#257dff' } },
        { value: values[1], name: '数据', itemStyle: { color: 'rgba(211, 214, 222, 0.15)' } },
      ],
    },
  ],
})

const chartOptions1 = computed<EChartsOption>(() => createOptions('转化率', '13%', [1000, 130]))
const chartOptions2 = computed<EChartsOption>(() => createOptions('退单率', '5%', [1000, 50]))
const chartOptions3 = computed<EChartsOption>(() => createOptions('跳失率', '43%', [1000, 430]))
</script>

<template>
  <DatavPanel title="核心指标" :border-box="DatavBorderBox" class="h-full">
    <div class="grid grid-cols-3 gap-4 h-full">
      <v-chart class="w-full h-full" :option="chartOptions1" autoresize />
      <v-chart class="w-full h-full" :option="chartOptions2" autoresize />
      <v-chart class="w-full h-full" :option="chartOptions3" autoresize />
    </div>
  </DatavPanel>
</template>
