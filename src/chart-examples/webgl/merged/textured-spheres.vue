<!--
  贴图球体合集（吸收 vis-geo-earth 的 3 条球体贴图示例）
  原条目：mars / normalmap / with-texture
  同一套球体 + 贴图渲染管线，分别演示火星颜色贴图、地球法线贴图与普通地球贴图。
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
import Mars from '@webgl-examples/graphics/vis-geo-earth/examples/mars.vue'
import NormalMap from '@webgl-examples/graphics/vis-geo-earth/examples/normalmap.vue'
import WithTexture from '@webgl-examples/graphics/vis-geo-earth/examples/with-texture.vue'

const VARIANTS = [
  { label: '火星贴图', comp: markRaw(Mars) },
  { label: '地球法线', comp: markRaw(NormalMap) },
  { label: '贴图地球', comp: markRaw(WithTexture) },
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
