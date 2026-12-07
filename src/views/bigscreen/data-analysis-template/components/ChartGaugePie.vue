<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  value: number
  color: string
}>()

const option = computed(() => ({
    title: {
      text: props.value + '%',
      x: 'center',
      y: 'center',
      textStyle: {
        fontWeight: 'normal',
        color: '#fff',
        fontSize: '18',
      },
    },
    color: 'rgba(255,255,255,.3)',
    series: [
      {
        name: 'Line 1',
        type: 'pie',
        clockWise: true,
        radius: ['65%', '80%'],
        itemStyle: {
          normal: {
            label: { show: false },
            labelLine: { show: false },
          },
        },
        hoverAnimation: false,
        data: [
          {
            value: props.value,
            name: '已使用',
            itemStyle: {
              normal: {
                color: props.color,
                label: { show: false },
                labelLine: { show: false },
              },
            },
          },
          {
            name: '未使用',
            value: 100 - props.value,
          },
        ],
      },
    ],
  }))
</script>

<template>
  <div class="h-full w-full">
    <v-chart class="h-full w-full" :option="option" autoresize />
  </div>
</template>
