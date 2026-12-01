<!--
  大屏异步 chunk 失败时的兜底页。
  背景：BigScreenDetailPage 用 defineAsyncComponent 按需加载模板；网络中断、部署版本切换后
  旧 chunk 404、或加载超时，都会让页面停在 loading。这里给用户一个明确的失败态和两条出路，
  避免“无限转圈”。

  边界：
  - 不展示原始 error.message，避免把内部路径/堆栈带到演示现场；
  - 重新加载是整页刷新，因为失败的是模块加载，不是单个请求，重试组件实例无法恢复；
  - 返回列表走站内路由，不依赖 history 是否可回退。
-->
<template>
  <div class="bigscreen-load-error" role="alert">
    <div class="bigscreen-load-error__panel">
      <span class="bigscreen-load-error__eyebrow">BIG SCREEN RUNTIME</span>
      <h1 class="bigscreen-load-error__title">大屏加载失败</h1>
      <p class="bigscreen-load-error__desc">
        资源未能加载，可能是网络中断或页面版本已更新。可以重新加载，或先返回大屏列表。
      </p>
      <div class="bigscreen-load-error__actions">
        <AppButton variant="primary" @click="reload">重新加载</AppButton>
        <AppButton variant="text" @click="goBack">返回大屏列表</AppButton>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import AppButton from '@/components/common/AppButton.vue'

defineOptions({ name: 'BigScreenLoadError' })

// error 由 defineAsyncComponent 注入；这里只用于标记组件契约，不直接展示给用户。
defineProps<{ error?: Error }>()

const router = useRouter()

function reload() {
  window.location.reload()
}

function goBack() {
  void router.push('/bigscreen')
}
</script>

<style scoped>
.bigscreen-load-error {
  display: grid;
  min-height: 100dvh;
  place-items: center;
  padding: 24px;
  background:
    radial-gradient(circle at 50% 20%, rgba(37, 125, 255, 0.16), transparent 42%),
    #03050c;
  color: #dbe8ff;
}

.bigscreen-load-error__panel {
  width: min(520px, 100%);
  padding: 40px 32px;
  border: 1px solid rgba(120, 170, 255, 0.18);
  border-radius: 16px;
  background: rgba(8, 16, 36, 0.72);
  box-shadow: 0 24px 80px rgba(0, 0, 0, 0.45);
  text-align: center;
}

.bigscreen-load-error__eyebrow {
  display: block;
  margin-bottom: 14px;
  color: rgba(0, 212, 255, 0.62);
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 11px;
  letter-spacing: 0.18em;
}

.bigscreen-load-error__title {
  margin: 0;
  font-size: 26px;
  font-weight: 600;
}

.bigscreen-load-error__desc {
  margin: 12px auto 28px;
  max-width: 360px;
  color: rgba(219, 232, 255, 0.58);
  font-size: 13px;
  line-height: 1.8;
}

.bigscreen-load-error__actions {
  display: flex;
  justify-content: center;
  gap: 10px;
}
</style>
