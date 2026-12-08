<!--
像素着色场景集（吸收 mygrapics/pixels-shader 的 3 条同底图示例）
  原条目：combine / particle-pixels-shader / texture
  同一张照片底图与全屏 shader pass，分别演示纹理叠加、像素化粒子与灰度采样。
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
import Combine from '@webgl-examples/mygrapics/pixels-shader/combine.vue'
import Particles from '@webgl-examples/mygrapics/pixels-shader/particle-pixels-shader.vue'
import Texture from '@webgl-examples/mygrapics/pixels-shader/texture.vue'

const VARIANTS = [
  { label: '纹理叠加', comp: markRaw(Combine) },
  { label: '像素化粒子', comp: markRaw(Particles) },
  { label: '像素采样', comp: markRaw(Texture) },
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
