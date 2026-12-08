<!--
缓动曲线对比（吸收 graphics/animate_webgl 的 2 条颜色条示例）
  原条目：bezier-easing / lerp-easing
  同一套顶点颜色插值，对比贝塞尔缓动与普通线性缓动的节奏。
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
import Bezier from '@webgl-examples/graphics/animate_webgl/bezier-easing.vue'
import Lerp from '@webgl-examples/graphics/animate_webgl/lerp-easing.vue'

const VARIANTS = [
  { label: '贝塞尔缓动', comp: markRaw(Bezier) },
  { label: '缓动插值', comp: markRaw(Lerp) },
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
