<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/common/AppIcon.vue'
import { formatDate } from '@/utils/date'

const currentDate = computed(() => formatDate(new Date()))
</script>

<template>
  <header class="relative flex flex-col items-center justify-center py-6 sm:py-8 px-4">
    <!-- 顶部流光装饰线 -->
    <div class="absolute top-0 left-0 right-0 h-[2px] overflow-hidden">
      <div
        class="h-full w-full bg-gradient-to-r from-transparent via-primary to-transparent opacity-80"
      />
      <div
        class="absolute inset-0 h-full w-1/3 bg-gradient-to-r from-transparent via-accent-cyan to-transparent opacity-60 animate-shimmer"
      />
    </div>

    <!-- 背景光晕 -->
    <div
      class="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-20 rounded-full bg-primary/10 blur-3xl pointer-events-none"
    />

    <div class="relative z-10 flex flex-col items-center text-center gap-2 sm:gap-3 w-full">
      <!-- 主标题：渐变文字 + 光晕 -->
      <h1
        class="text-headline-sm sm:text-headline-md font-bold font-heading tracking-[4px] sm:tracking-[6px] bg-clip-text text-transparent bg-gradient-to-r from-primary via-accent-sky to-accent-cyan drop-shadow-[0_0_24px_rgb(var(--color-primary-rgb)/0.5)]"
      >
        数据可视化移动端
      </h1>

      <!-- 副标题：菱形装饰 + 标签化 -->
      <div class="flex items-center justify-center gap-3 sm:gap-4">
        <div class="flex items-center gap-1">
          <div class="w-1.5 h-1.5 rotate-45 bg-primary/60" />
          <div class="h-[1px] w-8 sm:w-14 bg-gradient-to-r from-primary/80 to-transparent" />
        </div>
        <span
          class="px-3 py-0.5 rounded-full text-xs sm:text-body-sm font-body text-text-secondary bg-surface/60 border border-primary/20 tracking-wider"
        >
          移动报表
        </span>
        <div class="flex items-center gap-1">
          <div class="h-[1px] w-8 sm:w-14 bg-gradient-to-l from-primary/80 to-transparent" />
          <div class="w-1.5 h-1.5 rotate-45 bg-primary/60" />
        </div>
      </div>

      <!-- 日期：移动端作为流式元素，桌面端绝对定位右上角 -->
      <div
        class="static sm:absolute sm:right-6 sm:top-1/2 sm:-translate-y-1/2 mt-3 sm:mt-0 flex items-center gap-2 px-3 py-1.5 sm:px-4 sm:py-2 rounded-full bg-gradient-to-r from-primary/10 to-accent-cyan/10 border border-primary/30 backdrop-blur-md shadow-[0_0_20px_rgb(var(--color-primary-rgb)/0.15),inset_0_0_12px_rgb(var(--color-primary-rgb)/0.06)]"
      >
        <span class="relative flex h-2 w-2">
          <span
            class="absolute inline-flex h-full w-full rounded-full bg-accent-cyan opacity-75 animate-ping"
          />
          <span class="relative inline-flex rounded-full h-2 w-2 bg-accent-cyan" />
        </span>
        <AppIcon icon="ms:calendar_today" :size="14" class="text-accent-cyan" />
        <span class="text-xs sm:text-body-sm text-text font-mono">{{ currentDate }}</span>
      </div>
    </div>
  </header>
</template>

<style scoped>
@keyframes shimmer {
  0% {
    transform: translateX(-150%);
  }
  100% {
    transform: translateX(350%);
  }
}

.animate-shimmer {
  animation: shimmer 4s ease-in-out infinite;
}
</style>
