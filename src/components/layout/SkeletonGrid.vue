<script setup lang="ts">
// 显式引入组件本体：vitest 的 SSR 转换中 unplugin-vue-components 的 resolver 不生效
//（同 AppButton/AppInput 约定）；样式在 main.ts 全局引入
import { ElSkeletonItem } from 'element-plus/es/components/skeleton/index.mjs'

withDefaults(
  defineProps<{
    count?: number
  }>(),
  {
    count: 12,
  }
)
</script>

<template>
  <div class="skeleton-grid" role="status" aria-label="内容加载中">
    <div v-for="i in count" :key="i" class="skeleton-card">
      <div class="skeleton-card__preview">
        <div class="skeleton-card__chrome">
          <span class="skeleton-dot" />
          <span class="skeleton-dot" />
          <span class="skeleton-dot" />
        </div>
        <el-skeleton-item variant="image" class="skeleton-card__media" />
      </div>
      <div class="skeleton-card__info">
        <el-skeleton-item variant="text" class="skeleton-line skeleton-line--title" />
        <el-skeleton-item variant="text" class="skeleton-line skeleton-line--desc" />
        <el-skeleton-item variant="text" class="skeleton-line skeleton-line--meta" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.skeleton-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 20px;
  width: 100%;
  margin-bottom: 40px;
}

.skeleton-card {
  background: rgb(var(--color-surface-rgb));
  border: 1px solid rgb(var(--color-border-glass-rgb) / 0.15);
  border-radius: var(--radius-lg);
  overflow: hidden;
}

.skeleton-card__preview {
  position: relative;
  height: 158px;
  background: rgb(var(--color-surface-dim-rgb));
  border-bottom: 1px solid rgb(var(--color-border-glass-rgb) / 0.1);
}

.skeleton-card__chrome {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 14px;
  background: rgb(var(--color-surface-rgb) / 0.6);
  border-bottom: 1px solid rgb(var(--color-border-glass-rgb) / 0.08);
}

.skeleton-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: rgb(var(--color-text-secondary-rgb) / 0.15);
}

.skeleton-card__media {
  display: block;
  width: 100%;
  height: 100%;
  --el-skeleton-color: rgb(var(--color-surface-variant-rgb));
  --el-skeleton-to-color: rgb(var(--color-surface-bright-rgb, var(--color-surface-variant-rgb)));
}

.skeleton-card__info {
  padding: 14px 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.skeleton-line {
  --el-skeleton-color: rgb(var(--color-surface-variant-rgb));
  --el-skeleton-to-color: rgb(var(--color-surface-bright-rgb, var(--color-surface-variant-rgb)));
}

.skeleton-line--title {
  width: 70%;
  height: 16px;
  border-radius: 6px;
}

.skeleton-line--desc {
  width: 90%;
  height: 12px;
  border-radius: 6px;
}

.skeleton-line--meta {
  width: 40%;
  height: 12px;
  border-radius: 6px;
}
</style>
