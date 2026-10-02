<template>
  <div class="fixed inset-0 bg-[#050914]">
    <DatavContainer :options="{ width: 1920, height: 1080, debounceDelay: 100 }">
      <div class="bigscreen-root w-full h-full text-white overflow-hidden relative">
        <!-- 背景网格 -->
        <div class="bg-grid absolute inset-0 pointer-events-none" />
        <!-- 背景光晕 -->
        <div class="bg-glow bg-glow--tl absolute pointer-events-none" />
        <div class="bg-glow bg-glow--tr absolute pointer-events-none" />
        <div class="bg-glow bg-glow--bl absolute pointer-events-none" />
        <div class="bg-glow bg-glow--br absolute pointer-events-none" />
        <slot />
      </div>
    </DatavContainer>
  </div>
</template>

<script setup lang="ts">
import DatavContainer from '@/components/datav/DatavContainer.vue'
</script>

<style scoped>
.bigscreen-root {
  background: linear-gradient(180deg, #060b18 0%, #0a1128 40%, #0d1a3a 70%, #080e20 100%);
}

/* 网格背景 */
.bg-grid {
  background-image:
    linear-gradient(rgba(37, 125, 255, 0.04) 1px, transparent 1px),
    linear-gradient(90deg, rgba(37, 125, 255, 0.04) 1px, transparent 1px);
  background-size: 40px 40px;
  opacity: 0.6;
}

/* 四角光晕 */
.bg-glow {
  width: 40vw;
  height: 40vh;
  border-radius: 50%;
  filter: blur(120px);
  opacity: 0.12;
}

.bg-glow--tl {
  top: -10vh;
  left: -10vw;
  background: radial-gradient(circle, #1a5cff, transparent 70%);
}

.bg-glow--tr {
  top: -10vh;
  right: -10vw;
  background: radial-gradient(circle, #00d4ff, transparent 70%);
}

.bg-glow--bl {
  bottom: -10vh;
  left: -10vw;
  background: radial-gradient(circle, #7b2fff, transparent 70%);
}

.bg-glow--br {
  bottom: -10vh;
  right: -10vw;
  background: radial-gradient(circle, #00e5a0, transparent 70%);
}
</style>
