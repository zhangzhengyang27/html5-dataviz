<!--
  合并示例：OGC 服务合集（吸收 xyz / tms / wms / wmts 四条）
  同构点：都是“按不同 OGC 协议挂一层影像服务”，差异只在协议与端点。
  保留原组件作为变体，切换时重挂载，避免四份 Viewer 初始化代码并存。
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
import XyzLayer from '@cesium-examples/cesium-examples/cesiumExamples/layer/xyz.vue'
import TmsLayer from '@cesium-examples/cesium-examples/cesiumExamples/layer/tms.vue'
import WmsLayer from '@cesium-examples/cesium-examples/cesiumExamples/layer/wms.vue'
import WmtsLayer from '@cesium-examples/cesium-examples/cesiumExamples/layer/wmts.vue'

// 合集页只负责“切换 + 重挂载”：每个变体仍是独立 SFC，卸载时会走各自的
// viewer 销毁与监听清理，因此不需要在这里再维护一份 Cesium 实例。
const VARIANTS = [
  { label: 'XYZ', comp: markRaw(XyzLayer) },
  { label: 'TMS', comp: markRaw(TmsLayer) },
  { label: 'WMS', comp: markRaw(WmsLayer) },
  { label: 'WMTS', comp: markRaw(WmtsLayer) },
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
