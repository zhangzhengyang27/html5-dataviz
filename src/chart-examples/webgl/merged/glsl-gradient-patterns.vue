<!--
  合并示例：GLSL 渐变与图案（吸收 kaikeba「GLSL ES 语言」4 条同构课时）
  原条目：15-渐变的画布 / 23-杂色 / 25-肌理 / 26-放射
  四条都是“全屏四边形 + 片元着色器”的纯图案演示，差异只在 fragment 源码；
  这里保留各自组件作为变体，切换时整页重挂载，视觉效果与单条详情页一致。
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
import GradientCanvas from '@webgl-examples/webgl/kaikeba-webgl/08-glsl-es语言/15-渐变的画布.vue'
import Speckle from '@webgl-examples/webgl/kaikeba-webgl/08-glsl-es语言/23-杂色.vue'
import Texture from '@webgl-examples/webgl/kaikeba-webgl/08-glsl-es语言/25-肌理.vue'
import Radiate from '@webgl-examples/webgl/kaikeba-webgl/08-glsl-es语言/26-放射.vue'

const VARIANTS = [
  { label: '渐变画布', comp: markRaw(GradientCanvas) },
  { label: '杂色', comp: markRaw(Speckle) },
  { label: '肌理', comp: markRaw(Texture) },
  { label: '放射', comp: markRaw(Radiate) },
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
