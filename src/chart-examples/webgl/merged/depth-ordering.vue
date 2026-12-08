<!--
  深度与绘制顺序（吸收 study-webgl 三维世界章节的 3 条同场景示例）
  原条目：10-深度冲突 / 7-三位一体-mvp / 8-画家算法应用
  同一组彩色椎体，分别展示 MVP 变换、画家算法排序与深度测试冲突。
-->
<template>
  <div class="merged-root">
    <component :is="activeVariant.comp" :key="activeVariant.label" />
    <div class="mode-bar">
      <button
        v-for="v in VARIANTS"
        :key="v.label"
        class="mode-pill"
        :class="{ active: v.label === activeVariant.label }"
        type="button"
        @click="activeVariant = v"
      >
        {{ v.label }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { markRaw, ref } from 'vue'
import DepthConflict from '@webgl-examples/webgl/study-webgl/3-三维世界与光照/10-深度冲突.vue'
import Mvp from '@webgl-examples/webgl/study-webgl/3-三维世界与光照/7-三位一体-mvp.vue'
import Painter from '@webgl-examples/webgl/study-webgl/3-三维世界与光照/8-画家算法应用.vue'

const VARIANTS = [
  { label: '深度冲突', comp: markRaw(DepthConflict) },
  { label: '三位一体（MVP）', comp: markRaw(Mvp) },
  { label: '画家算法', comp: markRaw(Painter) },
]
const activeVariant = ref(VARIANTS[0])
</script>

<style scoped>
.merged-root :deep(.graphics-root) {
  display: flex;
  align-items: center;
  justify-content: center;
}

.merged-root {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.mode-bar {
  position: absolute;
  top: 12px;
  left: 50%;
  z-index: 10;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  max-width: 70%;
  transform: translateX(-50%);
}

.mode-pill {
  padding: 4px 10px;
  border: 1px solid rgba(255, 255, 255, 0.25);
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.55);
  color: rgba(255, 255, 255, 0.85);
  font-size: 12px;
  cursor: pointer;
}

.mode-pill.active {
  border-color: transparent;
  background: rgba(255, 210, 0, 0.9);
  color: #222;
}
</style>
