<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  title: string
  value: number
  max: number
  unit: string
}>()

function getOption(title: string, value: number, max: number, unit: string) {
  const displayValue = unit === '%' ? value : value
  const displayText = unit === '%' ? `${displayValue}%` : `${displayValue}${unit}`
  const remaining = unit === '%' ? 100 - value : max - value

  return {
    title: {
      text: title,
      subtext: displayText,
      x: 'center',
      y: 'center',
      itemGap: 5,
      textStyle: {
        color: '#B7E1FF',
        fontWeight: 'normal',
        fontSize: 12,
      },
      subtextStyle: {
        color: '#B7E1FF',
        fontWeight: 'bolder',
        fontSize: 14,
      },
    },
    series: [
      {
        type: 'pie',
        center: ['50%', '50%'],
        radius: ['65%', '78%'],
        tooltip: { show: false },
        data: [
          {
            name: '达成率',
            value: value,
            itemStyle: { color: 'rgba(0,153,255,0.8)' },
            hoverAnimation: false,
            label: { show: false },
            labelLine: { show: false },
          },
          {
            name: '剩余',
            value: remaining,
            itemStyle: { color: 'rgba(0,153,255,0.1)' },
            hoverAnimation: false,
            label: { show: false },
            labelLine: { show: false },
          },
        ],
      },
      {
        type: 'pie',
        center: ['50%', '50%'],
        radius: ['82%', '85%'],
        hoverAnimation: false,
        data: [
          {
            value: 100,
            itemStyle: { color: 'rgba(0,153,255,0.3)' },
            label: { show: false },
            labelLine: { show: false },
          },
        ],
      },
      {
        type: 'pie',
        center: ['50%', '50%'],
        radius: ['60%', '62%'],
        hoverAnimation: false,
        data: [
          {
            value: 100,
            itemStyle: { color: 'rgba(0,153,255,0.3)' },
            label: { show: false },
            labelLine: { show: false },
          },
        ],
      },
    ],
  }
}

const option = computed(() => getOption(props.title, props.value, props.max, props.unit))
</script>

<template>
  <v-chart class="w-full h-full" :option="option" autoresize />
</template>
