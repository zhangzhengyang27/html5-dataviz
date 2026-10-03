<template>
  <DatavCountTo
    class="bdp-flop inline-block font-semibold"
    style="font-variant-numeric: tabular-nums"
    :end-val="props.config.number[0]"
    :decimals="props.config.toFixed ?? 0"
    :style="textStyle"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import DatavCountTo from '@/components/datav/DatavCountTo.vue'

const props = defineProps<{
  config: {
    number: number[]
    toFixed?: number
    textAlign?: string
    content?: string
    style?: { fontSize?: number; color?: string }
  }
}>()

const textStyle = computed(() => ({
  fontSize: props.config.style?.fontSize ? `${props.config.style.fontSize}px` : '20px',
  color: props.config.style?.color || '#fff',
  textAlign: (props.config.textAlign || 'left') as 'left' | 'center' | 'right',
}))
</script>
