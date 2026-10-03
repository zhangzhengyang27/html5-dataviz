<!--
  顶部头部组件 (TopHeader Component)
  功能：展示数据可视化大屏的顶部标题栏，包含标题和实时时间显示
  特点：
    - 展示中英文标题
    - 实时显示当前日期和时间
    - 包含全屏切换按钮
    - 深色背景设计，适合数据可视化大屏
    - 响应式布局，自适应宽度
-->
<template>
  <div class="flex items-center w-full h-full bg-[rgb(36,31,32)] px-16 box-border">
    <!-- 标题文字区域 -->
    <div class="flex-1 ml-10">
      <div class="text-white font-bold text-[60px] tracking-[2px]">外卖业务数据大盘</div>
      <div class="text-white text-[35px] tracking-[1px]">Delivery Overview of Business Data</div>
    </div>

    <!-- 右侧时间区域 -->
    <div class="flex items-center justify-start">
      <!-- 全屏切换按钮 -->
      <button
        @click="toggleFullscreen"
        class="flex items-center justify-center w-[80px] h-[80px] mr-[30px] bg-[rgb(60,61,64)] hover:bg-[rgb(70,71,74)] rounded-lg transition-all duration-300 cursor-pointer group"
        title="切换全屏"
      >
        <!-- 全屏图标 -->
        <AppIcon
          v-if="!isFullscreenMode"
          icon="ms:fullscreen"
          :size="40"
          class="text-white group-hover:text-[rgb(197,251,121)] transition-colors"
        />
        <!-- 退出全屏图标 -->
        <AppIcon
          v-else
          icon="ms:fullscreen-exit"
          :size="40"
          class="text-[rgb(197,251,121)] group-hover:text-white transition-colors"
        />
      </button>

      <!-- 日期显示 -->
      <div class="w-[330px] text-right text-[52px] text-white font-medium" style="font-family: DIN">
        {{ date }}
      </div>

      <!-- 时间显示 -->
      <div
        class="w-[220px] text-[52px] text-[rgb(197,251,121)] font-medium ml-[30px]"
        style="font-family: DIN"
      >
        {{ time }}
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useFullscreen } from '@vueuse/core'
import AppIcon from '@/components/common/AppIcon.vue'
import { useDateTime } from '@/composables/useDateTime'

/** 使用日期时间 Hook */
const { date, time } = useDateTime()

/** 使用全屏控制 Hook */
const { isFullscreen: isFullscreenMode, toggle: toggleFullscreen } = useFullscreen()
</script>
