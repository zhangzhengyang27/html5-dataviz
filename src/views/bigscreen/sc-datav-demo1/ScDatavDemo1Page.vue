<script setup lang="ts">
import { ref, onUnmounted } from 'vue'
import { useMap } from './composables/useMap'
import { useDemo1Store } from './stores/demo1Store'
import DataPanel from './components/DataPanel.vue'
import Loading from './components/Loading.vue'

const containerRef = ref<HTMLDivElement | null>(null)
const store = useDemo1Store()

const { loaded } = useMap(containerRef)

onUnmounted(() => {
  store.reset()
})
</script>

<template>
  <div class="sc-demo1">
    <div ref="containerRef" class="sc-demo1__map"></div>
    <DataPanel class="sc-demo1__panel" />
    <Loading v-if="!loaded" />
  </div>
</template>

<style scoped>
.sc-demo1 {
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background-color: #fff5e8;
}

.sc-demo1__map {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.sc-demo1__panel {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
</style>

<style>
.sc-map-label {
  pointer-events: none;
  width: max-content;
  display: flex;
  background: #ffffff;
  border: 1px solid currentColor;
  color: #fdb961;
  font-size: 14px;
  padding-inline: 4px;
  border-radius: 4px;
  white-space: nowrap;
  user-select: none;
}

.sc-map-tooltip {
  background: rgba(255, 245, 232, 0.7);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 8px;
  padding: 12px 16px;
  color: #656565;
  font-size: 12px;
  pointer-events: none;
  user-select: none;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
  min-width: 120px;
}

.sc-map-tooltip__name {
  font-weight: bold;
  margin-bottom: 8px;
  color: #ea580c;
}

.sc-map-tooltip__row {
  display: flex;
  justify-content: space-between;
  gap: 24px;
  line-height: 1.8;
  margin-bottom: 4px;
}

.sc-map-tooltip__row:last-child {
  margin-bottom: 0;
}
</style>
