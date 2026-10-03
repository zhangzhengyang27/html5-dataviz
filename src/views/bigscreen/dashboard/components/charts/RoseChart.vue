<template>
  <v-chart class="w-full h-[220px]" :option="chartOption" autoresize />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { darkTheme } from '@/config/dashboardDark'
import type { RoseChartData } from '@/types/datavDashboard'

const props = defineProps<{
  cdata: RoseChartData
}>()

const chartOption = computed(() => ({
  ...darkTheme,
  tooltip: {
    trigger: 'item',
    formatter: '{a} <br/>{b} : {c} ({d}%)',
  },
  legend: {
    orient: 'horizontal',
    icon: 'circle',
    bottom: 0,
    data: props.cdata.xData,
    textStyle: { color: '#fff' },
  },
  series: [
    {
      name: '通过率统计',
      type: 'pie',
      radius: [10, 70],
      roseType: 'area',
      center: ['50%', '42%'],
      data: props.cdata.seriesData,
    },
  ],
}))
</script>
