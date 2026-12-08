<!--
  合集示例的共用切换壳。
  每个变体仍是原来的完整 ExampleScene 组件，切换时按 label 重挂载，
  这样相机、控制器、GUI、渲染循环都由原组件自己初始化与销毁，合集层不重复实现场景逻辑。
-->
<template>
  <div class="merged-root">
    <component
      :is="active.comp"
      :key="active.label"
    />
    <div class="mode-bar">
      <button
        v-for="v in variants"
        :key="v.label"
        class="mode-pill"
        :class="{ active: v.label === active.label }"
        type="button"
        @click="active = v"
      >
        {{ v.label }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, type Component } from 'vue'

export interface MergedVariant {
  label: string
  comp: Component
}

const props = defineProps<{
  variants: MergedVariant[]
}>()

const active = ref(props.variants[0])
</script>

<style scoped>
.merged-root {
  position: relative;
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
  justify-content: center;
  gap: 6px;
  max-width: 72%;
  transform: translateX(-50%);
}

.mode-pill {
  padding: 4px 10px;
  border: 1px solid rgba(255, 255, 255, 0.25);
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.55);
  color: rgba(255, 255, 255, 0.85);
  font-size: 12px;
  line-height: 20px;
  white-space: nowrap;
  cursor: pointer;
}

.mode-pill.active {
  border-color: transparent;
  background: rgba(255, 210, 0, 0.9);
  color: #222;
}
</style>
