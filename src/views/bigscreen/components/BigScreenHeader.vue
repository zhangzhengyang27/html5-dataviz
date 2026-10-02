<template>
  <header class="bigscreen-header relative flex items-center justify-center h-[72px] shrink-0">
    <!-- 顶部装饰线 -->
    <div class="absolute top-0 left-0 right-0 h-[2px]">
      <div class="h-full bg-gradient-to-r from-transparent via-primary to-transparent opacity-60" />
    </div>

    <!-- 左侧装饰 -->
    <div class="flex-1 flex items-center justify-end pr-6">
      <div class="flex items-center gap-2">
        <div class="w-[60px] h-[1px] bg-gradient-to-r from-transparent to-primary opacity-50" />
        <div class="w-[8px] h-[8px] rotate-45 border border-primary opacity-60" />
        <div class="w-[120px] h-[1px] bg-gradient-to-r from-primary to-transparent opacity-30" />
      </div>
    </div>

    <!-- 标题区域 -->
    <div class="flex items-center justify-center gap-4 w-[680px] flex-shrink-0 relative">
      <!-- 标题背景光效 -->
      <div
        class="absolute inset-0 bg-gradient-to-r from-transparent via-primary/8 to-transparent"
      />

      <Decorations type="8" class="w-[160px] relative z-10" />

      <div class="flex flex-col items-center justify-center relative z-10">
        <span class="header-title text-[32px] font-bold tracking-[8px] text-text whitespace-nowrap">
          {{ title }}
        </span>
        <div class="mt-1 flex items-center gap-2">
          <div class="w-[40px] h-[1px] bg-gradient-to-r from-transparent to-primary" />
          <div
            class="w-[6px] h-[6px] rounded-full bg-primary shadow-[0_0_8px_rgb(var(--color-primary-rgb))]"
          />
          <div class="w-[40px] h-[1px] bg-gradient-to-l from-transparent to-primary" />
        </div>
      </div>

      <Decorations type="8" reverse class="w-[160px] relative z-10" />
    </div>

    <!-- 右侧装饰 -->
    <div class="flex-1 flex items-center justify-start pl-6">
      <div class="flex items-center gap-2">
        <div class="w-[120px] h-[1px] bg-gradient-to-r from-transparent to-primary opacity-30" />
        <div class="w-[8px] h-[8px] rotate-45 border border-primary opacity-60" />
        <div class="w-[60px] h-[1px] bg-gradient-to-l from-transparent to-primary opacity-50" />
      </div>
    </div>
  </header>
</template>

<script setup lang="ts">
import Decorations from '@/components/datav/DatavDecorations.vue'

defineProps<{
  title: string
}>()
</script>

<style scoped>
.bigscreen-header {
  background: linear-gradient(
    180deg,
    rgb(var(--color-background-rgb) / 0.9) 0%,
    rgb(var(--color-background-rgb) / 0.3) 100%
  );
  border-bottom: 1px solid rgb(var(--color-primary-rgb) / 0.15);
}

.header-title {
  text-shadow:
    0 0 20px rgb(var(--color-primary-rgb) / 0.5),
    0 0 40px rgb(var(--color-primary-rgb) / 0.3),
    0 2px 4px rgb(var(--color-shadow-rgb) / 0.5);
  letter-spacing: 8px;
}
</style>
