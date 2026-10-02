<template>
  <div class="flex flex-col gap-2.5 py-2">
    <div
      v-for="item in props.config.data"
      :key="item.name"
      class="flex items-center gap-2 text-[13px] text-[#d3d6dd]"
    >
      <span class="w-[60px] flex-shrink-0 text-right">{{ item.name }}</span>
      <span class="flex-1 h-[10px] bg-white/8 rounded overflow-hidden">
        <i
          class="block h-full rounded transition-[width] duration-600 ease"
          :style="{
            width: `${(item.value / maxValue) * 100}%`,
            background: 'linear-gradient(90deg, #257dff, #50e3c2)',
          }"
        ></i>
      </span>
      <span class="w-10 text-right" style="font-variant-numeric: tabular-nums">{{
        item.value
      }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  config: {
    data: { name: string; value: number }[]
  }
}>()

const maxValue = computed(() => Math.max(...props.config.data.map((item) => item.value), 1))
</script>
