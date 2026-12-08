<!--
  合并示例：圆点渲染性能对比（吸收 graphics/performance-basic 3 条同题示例）
  原条目：canvas-circles / ogl-circles / svg-circles
  同一个“大量圆点”负载分别交给 Canvas2D、OGL/WebGL、SVG，用来横向比较
  绘制路径与帧率；保留原组件切换，性能数字仍是各自真实结果。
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
import CanvasCircles from '@webgl-examples/graphics/performance-basic/canvas-circles.vue'
import OglCircles from '@webgl-examples/graphics/performance-basic/ogl-circles.vue'
import SvgCircles from '@webgl-examples/graphics/performance-basic/svg-circles.vue'

const VARIANTS = [
  { label: 'Canvas2D', comp: markRaw(CanvasCircles) },
  { label: 'OGL / WebGL', comp: markRaw(OglCircles) },
  { label: 'SVG', comp: markRaw(SvgCircles) },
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
