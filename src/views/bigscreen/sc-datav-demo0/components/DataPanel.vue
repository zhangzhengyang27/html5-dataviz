<!--
  sc-datav Demo0 数据面板组件
  参考 /Users/xiaoye/Desktop/sc-datav-main/src/pages/Demo0/panel/index.tsx
  功能：经济运行监测面板，包含 4 个图表卡片、样式切换与纯净模式
-->
<template>
  <div
    v-if="isCompact"
    class="absolute left-1/2 top-1/2 z-[110] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-white/15 bg-black/45 px-5 py-3 text-center backdrop-blur-md pointer-events-none"
  >
    <p class="text-sm text-white/70">3D 场景可拖动查看</p>
    <p class="mt-1 text-xs text-white/40">数据面板建议桌面端 1920×1080 打开</p>
  </div>
  <AutoFit v-else>
    <div ref="radialRef" class="sc-panel__radial" />

    <div ref="topBox.ref" class="sc-panel__title-wrapper">
      <h1 class="sc-panel__title">经济运行监测</h1>
    </div>

    <div class="sc-panel__grid">
      <div ref="leftBox.ref" class="sc-panel__card" style="grid-area: 1 / 1 / 3 / 2">
        <div class="sc-panel__card-title">月度进出口商品总价值</div>
        <Chart1 class="sc-panel__chart" />
      </div>

      <div ref="leftBox1.ref" class="sc-panel__card" style="grid-area: 3 / 1 / 5 / 2">
        <div class="sc-panel__card-title">进出口商品品类贸易值</div>
        <Chart2 class="sc-panel__chart" />
      </div>

      <div ref="rightBox.ref" class="sc-panel__card" style="grid-area: 1 / 4 / 3 / 5">
        <div class="sc-panel__card-title" style="text-align: right">三产季度增加值</div>
        <Chart3 class="sc-panel__chart" />
      </div>

      <div ref="rightBox1.ref" class="sc-panel__card" style="grid-area: 3 / 4 / 5 / 5">
        <div class="sc-panel__card-title" style="text-align: right">进出口商品信息</div>
        <Chart4 class="sc-panel__chart" />
      </div>
    </div>

    <div ref="bottomBox.ref" class="sc-panel__bottom-box">
      <button class="sc-panel__btn" @click="emit('toggle-map-style')">切换样式</button>
      <button class="sc-panel__btn" @click="togglePureMode">纯净模式</button>
    </div>
  </AutoFit>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useCompactBigScreen } from '../../composables/useCompactBigScreen'
import { useMoveTo } from '../composables/useMoveTo'
import AutoFit from './AutoFit.vue'
import Chart1 from './Chart1.vue'
import Chart2 from './Chart2.vue'
import Chart3 from './Chart3.vue'
import Chart4 from './Chart4.vue'

const emit = defineEmits<{
  'toggle-map-style': []
  'toggle-pure-mode': [value: boolean]
}>()

const pureMode = ref(false)
const radialRef = ref<HTMLDivElement | null>(null)
const isCompact = useCompactBigScreen()

const topBox = useMoveTo('toBottom', 0.6, 1)
const leftBox = useMoveTo('toRight', 0.8, 1.5)
const leftBox1 = useMoveTo('toRight', 0.8, 1.5)
const rightBox = useMoveTo('toLeft', 0.8, 1.5)
const rightBox1 = useMoveTo('toLeft', 0.8, 1.5)
const bottomBox = useMoveTo('toTop', 0.8, 1.5, 'translateX(-50%)')

const startAll = () => {
  topBox.restart()
  leftBox.restart()
  leftBox1.restart()
  rightBox.restart()
  rightBox1.restart()
  bottomBox.restart()
  if (radialRef.value) radialRef.value.style.opacity = '1'
}

const reverseAll = () => {
  topBox.reverse()
  leftBox.reverse()
  leftBox1.reverse()
  rightBox.reverse()
  rightBox1.reverse()
  bottomBox.reverse()
  if (radialRef.value) radialRef.value.style.opacity = '0'
}

const togglePureMode = () => {
  pureMode.value = !pureMode.value
  emit('toggle-pure-mode', pureMode.value)
  if (pureMode.value) {
    reverseAll()
  } else {
    startAll()
  }
}

onMounted(() => {
  startAll()
})
</script>

<style scoped>
.sc-panel__radial {
  position: absolute;
  inset: 0;
  z-index: -1;
  background: radial-gradient(transparent 60%, black);
  transition: opacity 0.8s;
}

.sc-panel__title-wrapper {
  position: relative;
  height: 100px;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  padding-left: 20px;
  margin: 20px 20px 0;
  pointer-events: auto;
  backdrop-filter: blur(10px);
  border: 1px solid rgba(141, 141, 141, 0.2);
  border-radius: 4px;
  overflow: hidden;
}

.sc-panel__title-wrapper::before {
  content: '';
  position: absolute;
  inset: 0;
  background-image: url('/sc-datav/assets/card_bg.jpg');
  background-size: 100px;
  opacity: 0.2;
  z-index: -1;
}

.sc-panel__title {
  font-family: 'pmzd', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  font-size: 36px;
  letter-spacing: 0;
  color: #ffffff;
  text-overflow: ellipsis;
  white-space: nowrap;
  overflow: hidden;
}

.sc-panel__grid {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  grid-template-rows: repeat(4, minmax(0, 1fr));
  gap: 20px;
  padding: 20px;
}

.sc-panel__card {
  position: relative;
  display: flex;
  flex-direction: column;
  color: #ffffff;
  pointer-events: auto;
  backdrop-filter: blur(10px);
  border: 1px solid rgba(141, 141, 141, 0.2);
  border-radius: 4px;
  overflow: hidden;
}

.sc-panel__card::before {
  content: '';
  position: absolute;
  inset: 0;
  background-image: url('/sc-datav/assets/card_bg.jpg');
  background-size: 100px;
  opacity: 0.2;
  z-index: -1;
}

.sc-panel__card-title {
  font-family: 'pmzd', 'PingFang SC', 'Microsoft YaHei', sans-serif;
  font-size: 28px;
  padding: 8px 16px;
  flex-shrink: 0;
}

.sc-panel__chart {
  flex: 1;
  min-height: 0;
  position: relative;
}

.sc-panel__bottom-box {
  position: absolute;
  bottom: 20px;
  left: 50%;
  display: flex;
  gap: 20px;
  pointer-events: auto;
}

.sc-panel__btn {
  padding: 8px 20px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 4px;
  color: #ffffff;
  cursor: pointer;
  transition: background 0.2s;
}

.sc-panel__btn:hover {
  background: rgba(255, 255, 255, 0.2);
}
</style>
