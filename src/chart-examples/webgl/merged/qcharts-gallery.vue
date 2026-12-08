<!--
QCharts 图表图元集（吸收 graphics/qcharts 的 7 条同库示例）
  原条目：area / bar / basic / g-line / line-bar / pie / g-radar
  同一套 QCharts + SpriteJS 渲染管线，只替换图表类型与数据映射。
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
import Area from '@webgl-examples/graphics/qcharts/area.vue'
import Bar from '@webgl-examples/graphics/qcharts/bar.vue'
import Basic from '@webgl-examples/graphics/qcharts/basic.vue'
import Line from '@webgl-examples/graphics/qcharts/g-line.vue'
import LineBar from '@webgl-examples/graphics/qcharts/line-bar.vue'
import Pie from '@webgl-examples/graphics/qcharts/pie.vue'
import Radar from '@webgl-examples/graphics/qcharts/g-radar.vue'

const VARIANTS = [
  { label: '面积图', comp: markRaw(Area) },
  { label: '柱状图', comp: markRaw(Bar) },
  { label: '基础图元', comp: markRaw(Basic) },
  { label: '折线图', comp: markRaw(Line) },
  { label: '折柱混合', comp: markRaw(LineBar) },
  { label: '饼图', comp: markRaw(Pie) },
  { label: '雷达图', comp: markRaw(Radar) },
]
const activeVariant = ref(VARIANTS[0])
</script>

<style scoped>
/* QCharts 的 tooltip 画布铺满 stage 并拦截指针，会让顶部切换条点不到；tooltip 仅用于悬浮提示，禁用其命中即可。 */
.merged-root :deep(canvas[data-layer-id='tooltip']) {
  pointer-events: none;
}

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
  z-index: 9999;
  top: 12px;
  left: 50%;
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
