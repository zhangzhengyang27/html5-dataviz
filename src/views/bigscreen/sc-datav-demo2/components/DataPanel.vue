<!--
  sc-datav Demo2 数据面板 - 100% 对齐源项目
  布局: CSS Grid 4col x 6row
  卡片: SVG 装饰边框
  图表: 6个 ECharts 图表与源项目配置完全一致
  动画: gsap 入场动画，依赖 mapPlayComplete 触发
-->
<template>
  <div
    v-if="isCompact"
    class="absolute left-1/2 top-1/2 z-[110] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-white/20 bg-black/45 px-5 py-3 text-center backdrop-blur-md pointer-events-none"
  >
    <p class="text-sm text-white/70">3D 场景可拖动查看</p>
    <p class="mt-1 text-xs text-white/40">数据面板建议桌面端 1920×1080 打开</p>
  </div>
  <div v-else class="panel-root">
    <!-- SVG 标题头 (对齐源 headder.tsx) -->
    <div ref="headerRef" class="header-area">
      <svg fill="none" viewBox="0 0 1920 85" width="100%" height="100%" preserveAspectRatio="none">
        <g clip-path="url(#ha)">
          <path fill="#3061DB" d="M1 2h76.5v2H1zm3-2H0v5l4-5z" />
          <path fill="#3061DB" fill-opacity="0.3" d="M92.999 2h527v2h-527z" />
          <path fill="#3061DB" d="M625 2h11.5v2H625z" />
          <g fill="#3061DB" opacity="0.8">
            <path fill-opacity="0.9" d="M691.851 19.469h3.44L680.939 29h-3.44l14.352-9.531Z" />
            <path fill-opacity="0.7" d="M698.206 19.469h3.44L687.294 29h-3.44l14.352-9.531Z" />
            <path fill-opacity="0.5" d="M704.56 19.469H708L693.648 29h-3.44l14.352-9.531Z" />
          </g>
          <text
            x="960"
            y="52"
            text-anchor="middle"
            fill="#FFF"
            fill-opacity="0.87"
            font-size="28"
            font-weight="bold"
            letter-spacing="4"
          >
            四川省电力监控大屏
          </text>
          <text
            x="960"
            y="75"
            text-anchor="middle"
            fill="#789EFF"
            fill-opacity="0.7"
            font-size="13"
            letter-spacing="6"
          >
            SICHUAN POWER MONITORING
          </text>
          <path
            fill="#3061DB"
            d="M22 83h344.5v2H22zm357 0h345v2h-345zm357.5 0h346v2h-346zm358.5 0h346v2h-346z"
          />
          <path fill="url(#hb)" d="M708 27h400v2H708z" />
        </g>
        <defs>
          <linearGradient id="hb" x1="708" x2="1108" y1="29" y2="29" gradientUnits="userSpaceOnUse">
            <stop offset="0" stop-color="#789EFF" stop-opacity="0.302" />
            <stop offset="1" stop-color="#789EFF" stop-opacity="0" />
          </linearGradient>
          <clipPath id="ha"><path fill="#fff" d="M0 85h1920V0H0v85Z" /></clipPath>
        </defs>
      </svg>
    </div>

    <!-- Grid 布局 -->
    <div class="grid-area">
      <div class="grid-empty"></div>
      <!-- 左侧列: 发电汇总 / 用电量预测 / 上半年发电情况 -->
      <div ref="leftBoxRef" class="grid-card" style="grid-area: 1 / 1 / 3 / 2">
        <CardFrame title="发电汇总">
          <Chart1Content />
        </CardFrame>
      </div>
      <div ref="leftBox1Ref" class="grid-card" style="grid-area: 3 / 1 / 5 / 2">
        <CardFrame title="用电量预测">
          <Chart2Content />
        </CardFrame>
      </div>
      <div ref="leftBox2Ref" class="grid-card" style="grid-area: 5 / 1 / 7 / 2">
        <CardFrame title="上半年发电情况">
          <Chart3Content />
        </CardFrame>
      </div>
      <!-- 右侧列: 电网设备数量 / 用电大市TOP5 / 故障异常 -->
      <div ref="rightBoxRef" class="grid-card" style="grid-area: 1 / 4 / 3 / 5">
        <CardFrame title="电网设备数量">
          <Chart4Content />
        </CardFrame>
      </div>
      <div ref="rightBox1Ref" class="grid-card" style="grid-area: 3 / 4 / 5 / 5">
        <CardFrame title="用电大市TOP5">
          <Chart5Content />
        </CardFrame>
      </div>
      <div ref="rightBox2Ref" class="grid-card" style="grid-area: 5 / 4 / 7 / 5">
        <CardFrame title="故障异常">
          <Chart6Content />
        </CardFrame>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
// @ts-nocheck
import { ref, shallowRef, onMounted, onUnmounted } from 'vue'
import { useCompactBigScreen } from '../../composables/useCompactBigScreen'
import { gsap } from 'gsap'
import CardFrame from './CardFrame.vue'
import Chart1Content from './Chart1Content.vue'
import Chart2Content from './Chart2Content.vue'
import Chart3Content from './Chart3Content.vue'
import Chart4Content from './Chart4Content.vue'
import Chart5Content from './Chart5Content.vue'
import Chart6Content from './Chart6Content.vue'

const isCompact = useCompactBigScreen()

// 弹入动画的 DOM 引用
const headerRef = shallowRef<HTMLElement | null>(null)
const leftBoxRef = shallowRef<HTMLElement | null>(null)
const leftBox1Ref = shallowRef<HTMLElement | null>(null)
const leftBox2Ref = shallowRef<HTMLElement | null>(null)
const rightBoxRef = shallowRef<HTMLElement | null>(null)
const rightBox1Ref = shallowRef<HTMLElement | null>(null)
const rightBox2Ref = shallowRef<HTMLElement | null>(null)

// gsap tweens
const tweens: gsap.core.Tween[] = []

// 创建弹入动画（暂存 paused，由外部 mapPlayComplete 触发）
const createMoveFrom = (
  el: HTMLElement | null,
  direction: 'toBottom' | 'toToTop' | 'toLeft' | 'toRight',
  duration: number,
  delay: number
) => {
  if (!el) return
  const fromMap: Record<string, string> = {
    toBottom: 'translate(0px, -100%)',
    toTop: 'translate(0px, 100%)',
    toLeft: 'translate(100%, 0px)',
    toRight: 'translate(-100%, 0px)',
  }
  const tween = gsap.fromTo(
    el,
    { opacity: 0, transform: fromMap[direction] },
    { opacity: 1, transform: 'translate(0px, 0px)', duration, delay }
  )
  tween.pause()
  tweens.push(tween)
}

// 暴露 restart 方法供外部调用
const restartAnimations = () => {
  tweens.forEach((t) => t.restart(true))
}

defineExpose({ restartAnimations })

onMounted(() => {
  createMoveFrom(headerRef.value, 'toBottom', 0.6, 0)
  createMoveFrom(leftBoxRef.value, 'toRight', 0.8, 0.5)
  createMoveFrom(leftBox1Ref.value, 'toRight', 0.8, 0.6)
  createMoveFrom(leftBox2Ref.value, 'toRight', 0.8, 0.7)
  createMoveFrom(rightBoxRef.value, 'toLeft', 0.8, 0.5)
  createMoveFrom(rightBox1Ref.value, 'toLeft', 0.8, 0.6)
  createMoveFrom(rightBox2Ref.value, 'toLeft', 0.8, 0.7)
})

onUnmounted(() => {
  tweens.forEach((t) => t.kill())
})
</script>

<style>
.panel-root {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 100;
  display: flex;
  flex-direction: column;
}

.header-area {
  position: relative;
  width: 100%;
  height: 85px;
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 5;
}

.grid-area {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  grid-template-rows: repeat(6, minmax(0, 1fr));
  gap: 20px;
  padding: 20px;
}

.grid-empty {
  grid-area: 2 / 2 / 6 / 4;
}

.grid-card {
  position: relative;
  pointer-events: auto;
}
</style>
