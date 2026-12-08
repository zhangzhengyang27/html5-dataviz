<!--
参数曲线与贝塞尔（吸收 mygrapics 的 4 条曲线示例）
  原条目：index-parametric / index-parametric-polar / quadratic / cubic
  同一套 Canvas2D 曲线绘制管线，对比参数方程、极坐标与二/三次贝塞尔。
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
import Parametric from '@webgl-examples/mygrapics/parametric/index-parametric.vue'
import Polar from '@webgl-examples/mygrapics/parametric-polar/index-parametric-polar.vue'
import Quadratic from '@webgl-examples/mygrapics/bezier/quadratic.vue'
import Cubic from '@webgl-examples/mygrapics/bezier/cubic.vue'

const VARIANTS = [
  { label: '参数方程', comp: markRaw(Parametric) },
  { label: '极坐标方程', comp: markRaw(Polar) },
  { label: '二次贝塞尔', comp: markRaw(Quadratic) },
  { label: '三次贝塞尔', comp: markRaw(Cubic) },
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
