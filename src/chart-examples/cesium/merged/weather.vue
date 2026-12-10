<!--
  合并示例：雨雪天气（吸收 snow / rain 两条）
  同构点：同一个 Cesium 粒子系统（ParticleSystem）只换贴图、速度和重力；
  合并后能直接对比雪与雨的参数差异。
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
import Snow from '@cesium-examples/cesium-examples/cesiumExamples/expand/snow.vue'
import Rain from '@cesium-examples/cesium-examples/cesiumExamples/expand/rain.vue'

// 合集页只负责“切换 + 重挂载”：每个变体仍是独立 SFC，卸载时会走各自的
// viewer 销毁与监听清理，因此不需要在这里再维护一份 Cesium 实例。
const VARIANTS = [
  { label: '雪', comp: markRaw(Snow) },
  { label: '雨', comp: markRaw(Rain) },
]
const activeVariant = ref(VARIANTS[0])
</script>

<style scoped>
.merged-root {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

/* 底部居中：各示例自带 HUD 多在四角与顶部提示条，这里避开它们 */
.mode-bar {
  position: absolute;
  bottom: 16px;
  left: 50%;
  z-index: 30;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  max-width: 72%;
  padding: 6px;
  border-radius: 999px;
  background: rgba(6, 14, 24, 0.72);
  border: 1px solid rgba(125, 211, 252, 0.28);
  backdrop-filter: blur(6px);
  transform: translateX(-50%);
}

.mode-pill {
  padding: 5px 12px;
  border: 1px solid transparent;
  border-radius: 999px;
  background: transparent;
  color: rgba(226, 242, 255, 0.78);
  font-size: 12px;
  line-height: 1.2;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease;
}

.mode-pill:hover {
  background: rgba(125, 211, 252, 0.16);
  color: #e6f6ff;
}

.mode-pill.active {
  background: rgba(125, 211, 252, 0.26);
  border-color: rgba(125, 211, 252, 0.55);
  color: #ffffff;
}
</style>
