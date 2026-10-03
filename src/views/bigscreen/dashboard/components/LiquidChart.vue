<template>
  <v-chart class="w-full h-full" :option="chartOption" autoresize />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import * as echarts from 'echarts'
import LiquidFill from '@echarts-x/custom-liquid-fill'

if (typeof (echarts as unknown as { use?: (plugin: unknown) => void }).use === 'function') {
  ;(echarts as unknown as { use: (plugin: unknown) => void }).use(LiquidFill)
}

const props = defineProps<{
  config: {
    data: number[]
    shape?: string
    formatter?: string
    waveNum?: number
  }
}>()

const chartOption = computed(() => {
  const value = props.config.data[0] ?? 0
  return {
    series: [
      {
        type: 'custom',
        coordinateSystem: 'none',
        renderItem: 'liquidFill',
        data: [value / 100],
        itemPayload: {
          radius: '90%',
          label: {
            formatter: () => `${value}%`,
            fontSize: 24,
            color: '#fff',
            insideColor: '#fff',
          },
          outline: {
            itemStyle: {
              borderColor: '#257dff',
              borderWidth: 1,
              color: 'none',
            },
            borderDistance: 4,
          },
          backgroundStyle: {
            color: 'rgba(37, 125, 255, 0.1)',
          },
          amplitude: 12,
          color: ['#257dff'],
          waveAnimation: true,
        },
      },
    ],
  }
})
</script>
