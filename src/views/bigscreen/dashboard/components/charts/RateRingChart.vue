<template>
  <div
    class="relative w-full h-full flex items-center justify-center"
    :style="{ '--rate-accent': props.colorObj.series.dataColor.normal }"
  >
    <div
      class="absolute inset-0 rounded-full"
      style="
        background: conic-gradient(
          from 0deg,
          transparent 0%,
          var(--rate-accent) 15%,
          transparent 35%,
          transparent 65%,
          var(--rate-accent) 85%,
          transparent 100%
        );
        opacity: 0.22;
        filter: blur(1.5px);
        animation: rate-spin 3s linear infinite;
      "
    ></div>
    <div class="relative z-10 w-[90%] h-[90%]">
      <v-chart :option="chartOption" autoresize />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { RateItem } from '@/types/datavDashboard'

const props = defineProps<{
  tips: number
  colorObj: RateItem['colorData']
}>()

const chartOption = computed(() => ({
  title: {
    text: `${props.tips}%`,
    left: 'center',
    top: 'center',
    textStyle: {
      color: props.colorObj.textStyle,
      fontSize: 20,
      fontWeight: 700,
      fontFamily: "'JetBrains Mono', ui-monospace, monospace",
      textShadowColor: props.colorObj.series.dataColor.shadowColor,
      textShadowBlur: 8,
    },
  },
  series: [
    {
      type: 'pie',
      radius: ['82%', '88%'],
      center: ['50%', '50%'],
      emphasis: { scale: false },
      color: props.colorObj.series.color,
      label: { show: false },
      silent: true,
      data: [{ value: 1, itemStyle: { color: 'rgba(255,255,255,0.06)' } }],
      animation: false,
    },
    {
      type: 'pie',
      radius: ['68%', '74%'],
      center: ['50%', '50%'],
      emphasis: { scale: false },
      color: props.colorObj.series.color,
      label: { show: false },
      data: [
        {
          value: props.tips,
          itemStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 1,
              y2: 1,
              colorStops: [
                { offset: 0, color: props.colorObj.series.dataColor.normal },
                {
                  offset: 1,
                  color: props.colorObj.series.dataColor.shadowColor,
                },
              ],
            },
            shadowBlur: 16,
            shadowColor: props.colorObj.series.dataColor.shadowColor,
            borderRadius: 6,
          },
        },
        {
          value: 100 - props.tips,
          itemStyle: { color: 'rgba(255,255,255,0.04)' },
        },
      ],
    },
    {
      type: 'pie',
      radius: ['52%', '54%'],
      center: ['50%', '50%'],
      emphasis: { scale: false },
      label: { show: false },
      silent: true,
      data: [{ value: 1, itemStyle: { color: 'rgba(255,255,255,0.08)' } }],
      animation: false,
    },
  ],
}))
</script>

<style scoped>
@keyframes rate-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
