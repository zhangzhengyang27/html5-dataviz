<script setup lang="ts">
import { watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useCompactBigScreen } from '../../composables/useCompactBigScreen'
import { useMoveTo } from '../composables/useMoveTo'
import { useDemo1Store } from '../stores/demo1Store'
import AutoFit from './AutoFit.vue'
import Header from './Header.vue'
import Footer from './Footer.vue'
import Chart1 from './Chart1.vue'
import Chart2 from './Chart2.vue'
import Chart3 from './Chart3.vue'
import Chart4 from './Chart4.vue'
import Chart5 from './Chart5.vue'
import Chart6 from './Chart6.vue'

const store = useDemo1Store()
const isCompact = useCompactBigScreen()
const { mapPlayComplete, mode } = storeToRefs(store)

const topBox = useMoveTo('toBottom', 0.6)
const leftBox = useMoveTo('toRight', 0.8, 0.5)
const leftBox1 = useMoveTo('toRight', 0.8, 0.6)
const leftBox2 = useMoveTo('toRight', 0.8, 0.7)
const rightBox = useMoveTo('toLeft', 0.8, 0.5)
const rightBox1 = useMoveTo('toLeft', 0.8, 0.6)
const rightBox2 = useMoveTo('toLeft', 0.8, 0.7)
const bottomBox = useMoveTo('toTop', 0.8, 0.5)

const startAll = () => {
  topBox.restart()
  bottomBox.restart()
  leftBox.restart()
  leftBox1.restart()
  leftBox2.restart()
  rightBox.restart()
  rightBox1.restart()
  rightBox2.restart()
}

const reverseAll = () => {
  topBox.reverse()
  leftBox.reverse()
  leftBox1.reverse()
  leftBox2.reverse()
  rightBox.reverse()
  rightBox1.reverse()
  rightBox2.reverse()
  bottomBox.reverse()
}

watch(mapPlayComplete, (v) => {
  if (v) startAll()
})

watch(mode, (v) => {
  if (v) {
    startAll()
  } else {
    reverseAll()
  }
})
</script>

<template>
  <div
    v-if="isCompact"
    class="absolute left-1/2 top-1/2 z-[110] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-white/20 bg-black/45 px-5 py-3 text-center backdrop-blur-md pointer-events-none"
  >
    <p class="text-sm text-white/70">3D 场景可拖动查看</p>
    <p class="mt-1 text-xs text-white/40">数据面板建议桌面端 1920×1080 打开</p>
  </div>
  <AutoFit v-else>
    <div ref="topBox.ref" class="sc-panel__header-wrap">
      <Header />
    </div>

    <div class="sc-panel__grid">
      <div ref="leftBox.ref" class="sc-panel__card" style="grid-area: 1 / 1 / 3 / 2">
        <div class="sc-panel__title">2025年规模指标分析<span>INDICATOR ANALYSIS</span></div>
        <Chart1 />
      </div>

      <div ref="leftBox1.ref" class="sc-panel__card" style="grid-area: 3 / 1 / 5 / 2">
        <div class="sc-panel__title">企业税收分析<span>TAX ANALYSIS</span></div>
        <Chart2 />
      </div>

      <div ref="leftBox2.ref" class="sc-panel__card" style="grid-area: 5 / 1 / 7 / 2">
        <div class="sc-panel__title">行政处罚信息<span>PENALTY INFORMATION</span></div>
        <Chart3 />
      </div>

      <div ref="rightBox.ref" class="sc-panel__card" style="grid-area: 1 / 4 / 3 / 5">
        <div class="sc-panel__title">企业收益总数统计<span>REVENUE STATISTICS</span></div>
        <Chart4 />
      </div>

      <div ref="rightBox1.ref" class="sc-panel__card" style="grid-area: 3 / 4 / 5 / 5">
        <div class="sc-panel__title">企业能耗分析<span>ENERGY CONSUMPTION ANALYSIS</span></div>
        <Chart5 />
      </div>

      <div ref="rightBox2.ref" class="sc-panel__card" style="grid-area: 5 / 4 / 7 / 5">
        <div class="sc-panel__title">企业税收分析<span>TAX ANALYSIS</span></div>
        <Chart6 />
      </div>
    </div>

    <div ref="bottomBox.ref" class="sc-panel__footer-wrap">
      <Footer />
    </div>
  </AutoFit>
</template>

<style scoped>
.sc-panel__header-wrap {
  pointer-events: auto;
}

.sc-panel__footer-wrap {
  position: relative;
  height: 100px;
  pointer-events: none;
}

.sc-panel__grid {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  grid-template-rows: repeat(6, minmax(0, 1fr));
  gap: 20px;
  padding: 20px;
}

.sc-panel__card {
  position: relative;
  background: rgba(255, 245, 232, 0.65);
  border: 1px solid rgba(255, 145, 0, 0.3);
  padding: 15px;
  backdrop-filter: blur(4px);
  border-radius: 4px;
  display: flex;
  flex-direction: column;
  pointer-events: auto;
  z-index: 9999;
}

.sc-panel__card::before {
  content: '';
  position: absolute;
  top: -1px;
  left: -1px;
  width: 10px;
  height: 10px;
  border-top: 2px solid #ea580c;
  border-left: 2px solid #ea580c;
  transition: color 0.3s ease, background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease, transform 0.3s ease, opacity 0.3s ease;
  pointer-events: none;
}

.sc-panel__card::after {
  content: '';
  position: absolute;
  bottom: -1px;
  right: -1px;
  width: 10px;
  height: 10px;
  border-bottom: 2px solid #ea580c;
  border-right: 2px solid #ea580c;
  transition: color 0.3s ease, background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease, transform 0.3s ease, opacity 0.3s ease;
  pointer-events: none;
}

.sc-panel__card:hover::before,
.sc-panel__card:hover::after {
  width: 100%;
  height: 100%;
  opacity: 0.5;
}

.sc-panel__title {
  font-size: 18px;
  margin-bottom: 10px;
  padding-left: 10px;
  border-left: 4px solid #fdb961;
  display: flex;
  justify-content: space-between;
  align-items: center;
  color: #5a4a42;
}

.sc-panel__title span {
  font-size: 10px;
  color: rgba(0, 0, 0, 0.4);
  font-weight: normal;
}
</style>
