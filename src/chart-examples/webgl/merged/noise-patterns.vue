<!--
  合并示例：噪声纹理（吸收 mygrapics/noise 4 条同构示例）
  原条目：noise-lines / noise-sdf / noise-sky / noise2d
  同一套全屏噪声着色器，仅噪声函数与调色/映射不同；保留原组件作为变体，
  切换时重挂载，避免把四份几乎相同的 GLSL 再复制一遍。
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
import NoiseLines from '@webgl-examples/mygrapics/noise/noise-lines.vue'
import NoiseSdf from '@webgl-examples/mygrapics/noise/noise-sdf.vue'
import NoiseSky from '@webgl-examples/mygrapics/noise/noise-sky.vue'
import Noise2d from '@webgl-examples/mygrapics/noise/noise2d.vue'

const VARIANTS = [
  { label: '噪声线条', comp: markRaw(NoiseLines) },
  { label: 'SDF 造型', comp: markRaw(NoiseSdf) },
  { label: '噪声星空', comp: markRaw(NoiseSky) },
  { label: '二维噪声', comp: markRaw(Noise2d) },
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
