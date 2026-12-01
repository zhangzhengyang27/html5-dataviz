<!--
  大屏异步组件加载壳。
  为什么需要它：大屏模板是路由级懒加载，若等待 chunk 期间只显示页面浅色背景，
  用户会先看到一张白纸（ioftv 已实测）。这里用深色壳承接首帧，避免白屏闪烁。
  边界：只负责“加载中”，不处理加载失败；失败由 AsyncComponent 的 errorComponent 或页面自身兜底。
-->
<template>
  <div class="bigscreen-loading" role="status" aria-live="polite" aria-label="大屏加载中">
    <div class="bigscreen-loading__grid" aria-hidden="true" />
    <div class="bigscreen-loading__center">
      <div class="bigscreen-loading__mark" aria-hidden="true">
        <span v-for="i in 4" :key="i" :style="{ '--delay': `${i * 0.12}s` }" />
      </div>
      <p class="bigscreen-loading__title">正在加载大屏</p>
      <p class="bigscreen-loading__sub">准备画布、数据与图表运行时</p>
      <div class="bigscreen-loading__bar" aria-hidden="true"><span /></div>
    </div>
  </div>
</template>

<style scoped>
.bigscreen-loading {
  position: fixed;
  inset: 0;
  z-index: 2147482000;
  display: grid;
  place-items: center;
  overflow: hidden;
  background:
    radial-gradient(circle at 50% 42%, rgba(37, 125, 255, 0.16), transparent 32%),
    linear-gradient(180deg, #03050c 0%, #060b18 55%, #03050c 100%);
  color: #dbe8ff;
}

.bigscreen-loading__grid {
  position: absolute;
  inset: -20%;
  background-image:
    linear-gradient(rgba(37, 125, 255, 0.05) 1px, transparent 1px),
    linear-gradient(90deg, rgba(37, 125, 255, 0.05) 1px, transparent 1px);
  background-size: 48px 48px;
  transform: perspective(600px) rotateX(58deg) translateY(12%);
  transform-origin: center bottom;
  opacity: 0.7;
}

.bigscreen-loading__center {
  position: relative;
  z-index: 1;
  text-align: center;
  padding: 24px;
}

.bigscreen-loading__mark {
  display: flex;
  align-items: flex-end;
  justify-content: center;
  gap: 5px;
  height: 46px;
  margin-bottom: 20px;
}

.bigscreen-loading__mark span {
  width: 7px;
  height: 18px;
  border-radius: 4px;
  background: linear-gradient(180deg, #00d4ff, #257dff);
  box-shadow: 0 0 18px rgba(37, 125, 255, 0.45);
  animation: loading-bars 1.1s ease-in-out infinite alternate;
  animation-delay: var(--delay);
}

.bigscreen-loading__mark span:nth-child(2) {
  height: 30px;
}
.bigscreen-loading__mark span:nth-child(3) {
  height: 40px;
}
.bigscreen-loading__mark span:nth-child(4) {
  height: 24px;
}

.bigscreen-loading__title {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
  letter-spacing: 0.16em;
  color: #f2f7ff;
}

.bigscreen-loading__sub {
  margin: 8px 0 18px;
  font-size: 12px;
  letter-spacing: 0.08em;
  color: rgba(219, 232, 255, 0.5);
}

.bigscreen-loading__bar {
  width: 180px;
  height: 2px;
  margin: 0 auto;
  overflow: hidden;
  border-radius: 999px;
  background: rgba(37, 125, 255, 0.18);
}

.bigscreen-loading__bar span {
  display: block;
  width: 42%;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, transparent, #00d4ff, transparent);
  animation: loading-scan 1.4s ease-in-out infinite;
}

@keyframes loading-bars {
  from {
    transform: scaleY(0.45);
    opacity: 0.5;
  }
  to {
    transform: scaleY(1);
    opacity: 1;
  }
}

@keyframes loading-scan {
  from {
    transform: translateX(-110%);
  }
  to {
    transform: translateX(340%);
  }
}

/* 尊重系统的“减少动态效果”，避免加载壳本身造成眩晕 */
@media (prefers-reduced-motion: reduce) {
  .bigscreen-loading__mark span,
  .bigscreen-loading__bar span {
    animation: none;
  }
}
</style>
