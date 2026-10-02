<script setup lang="ts">
/**
 * NotFoundPage - Stitch 风格 404 页面
 * 大数字 + 文案 + 双 CTA + 背景几何装饰
 */
import { useRouter } from 'vue-router'
import AppIcon from '@/components/common/AppIcon.vue'
import AppButton from '@/components/common/AppButton.vue'

const router = useRouter()

function goHome() {
  router.push({ name: 'TopicHub' })
}

function goExamples() {
  router.push({ name: 'ExamplesHub' })
}
</script>

<template>
  <div class="not-found-page">
    <!-- 背景装饰 -->
    <div class="not-found-deco" aria-hidden="true">
      <div class="not-found-deco__glow not-found-deco__glow--primary" />
      <div class="not-found-deco__glow not-found-deco__glow--secondary" />
      <div class="not-found-deco__grid" />
    </div>

    <div class="not-found-content">
      <p class="not-found-code">404</p>
      <h1 class="not-found-title">页面未找到</h1>
      <p class="not-found-desc">
        你访问的页面不存在或已被移除。<br />
        请检查 URL 是否正确，或从以下入口浏览内容。
      </p>
      <div class="not-found-actions">
        <AppButton variant="primary" class="not-found-btn" @click="goHome">
          <AppIcon icon="ms:home" :size="16" />
          返回首页
        </AppButton>
        <AppButton class="not-found-btn" @click="goExamples">
          <AppIcon icon="ms:code" :size="16" />
          浏览代码示例
        </AppButton>
      </div>
    </div>
  </div>
</template>

<style scoped>
.not-found-page {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: calc(100vh - var(--header-height));
  padding: var(--space-12) var(--page-padding-x);
  box-sizing: border-box;
  overflow: hidden;
}

/* 背景装饰：双色径向光晕 + 几何网格 */
.not-found-deco {
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;
}

.not-found-deco__glow {
  position: absolute;
  border-radius: 50%;
  filter: blur(100px);
}

.not-found-deco__glow--primary {
  top: 20%;
  left: 25%;
  width: 400px;
  height: 400px;
  background: rgb(var(--color-primary-rgb) / 0.18);
}

.not-found-deco__glow--secondary {
  bottom: 15%;
  right: 20%;
  width: 360px;
  height: 360px;
  background: rgb(var(--color-secondary-rgb) / 0.14);
}

.not-found-deco__grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgb(var(--color-border-glass-rgb) / 0.04) 1px, transparent 1px),
    linear-gradient(90deg, rgb(var(--color-border-glass-rgb) / 0.04) 1px, transparent 1px);
  background-size: 60px 60px;
  mask-image: radial-gradient(circle at 50% 50%, black 0%, transparent 70%);
  -webkit-mask-image: radial-gradient(circle at 50% 50%, black 0%, transparent 70%);
}

.not-found-content {
  position: relative;
  z-index: 1;
  text-align: center;
  max-width: 560px;
}

.not-found-code {
  margin: 0 0 var(--space-4);
  font-family: var(--font-heading);
  font-size: clamp(8rem, 18vw, 14rem);
  font-weight: 800;
  line-height: 0.9;
  letter-spacing: -0.05em;
  background: linear-gradient(
    135deg,
    rgb(var(--color-primary-rgb)) 0%,
    rgb(var(--color-secondary-rgb)) 50%,
    rgb(var(--color-primary-rgb)) 100%
  );
  background-size: 200% 100%;
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  filter: drop-shadow(0 8px 32px rgb(var(--color-primary-rgb) / 0.3));
  animation: not-found-shimmer 6s ease-in-out infinite;
}

@keyframes not-found-shimmer {
  0%,
  100% {
    background-position: 0% 50%;
  }
  50% {
    background-position: 100% 50%;
  }
}

.not-found-title {
  margin: 0 0 var(--space-4);
  font-family: var(--font-heading);
  font-size: clamp(1.5rem, 3vw, 2rem);
  font-weight: 700;
  letter-spacing: -0.02em;
  color: rgb(var(--color-text-rgb));
}

.not-found-desc {
  margin: 0 0 var(--space-8);
  font-family: var(--font-body);
  font-size: 1rem;
  line-height: 1.6;
  color: rgb(var(--color-text-secondary-rgb));
}

.not-found-actions {
  display: flex;
  gap: var(--space-3);
  flex-wrap: wrap;
  justify-content: center;
}

.not-found-btn {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

@media (prefers-reduced-motion: reduce) {
  .not-found-code {
    animation: none;
  }
}
</style>
