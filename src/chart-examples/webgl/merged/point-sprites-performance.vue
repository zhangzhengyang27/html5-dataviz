<!--
  点精灵与光斑性能（吸收 performance-more 的 4 条点渲染示例）
  原条目：point-primitives-circle / point-primitives-rect / spots-batch / spots-normal
  从单个圆/方点到海量光斑，对比图元形状与批处理对绘制性能的影响。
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
import PointCircle from '@webgl-examples/graphics/performance-more/point-primitives-circle.vue'
import PointRect from '@webgl-examples/graphics/performance-more/point-primitives-rect.vue'
import SpotsBatch from '@webgl-examples/graphics/performance-more/spots-batch.vue'
import SpotsNormal from '@webgl-examples/graphics/performance-more/spots-normal.vue'

const VARIANTS = [
  { label: '圆形光斑', comp: markRaw(PointCircle) },
  { label: '方形光斑', comp: markRaw(PointRect) },
  { label: '批处理', comp: markRaw(SpotsBatch) },
  { label: '常规光斑', comp: markRaw(SpotsNormal) },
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
