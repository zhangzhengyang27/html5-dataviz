<!--
  极坐标造型与色轮（吸收 mygrapics/polar-shader 与 shaping-functions 的 7 条同源示例）
  原条目：bud / clover / conic / hsvwheel / rose / circle-polar-shader / circle-shaping-functions
  同一套极坐标着色器函数，只换半径/角度映射；保留原组件切换，方便对照各种造型曲线。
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
import Bud from '@webgl-examples/mygrapics/polar-shader/bud.vue'
import Clover from '@webgl-examples/mygrapics/polar-shader/clover.vue'
import Conic from '@webgl-examples/mygrapics/polar-shader/conic.vue'
import HsvWheel from '@webgl-examples/mygrapics/polar-shader/hsvwheel.vue'
import Rose from '@webgl-examples/mygrapics/polar-shader/rose.vue'
import CirclePolar from '@webgl-examples/mygrapics/polar-shader/circle-polar-shader.vue'
import CircleShaping from '@webgl-examples/mygrapics/shaping-functions/circle-shaping-functions.vue'

const VARIANTS = [
  { label: '花苞', comp: markRaw(Bud) },
  { label: '三叶草', comp: markRaw(Clover) },
  { label: '锥形渐变', comp: markRaw(Conic) },
  { label: 'HSV 色轮', comp: markRaw(HsvWheel) },
  { label: '玫瑰线', comp: markRaw(Rose) },
  { label: '极坐标圆', comp: markRaw(CirclePolar) },
  { label: '圆形造型', comp: markRaw(CircleShaping) },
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
