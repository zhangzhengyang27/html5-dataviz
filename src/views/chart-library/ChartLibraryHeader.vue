<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/common/AppIcon.vue'

/**
 * 图表库页头：未选分类时是“品牌 + 搜索 + 统计”的大头部；
 * 选中分类后收成一行子标题，搜索能力由同一组件承接，避免两套输入框状态。
 */
const props = defineProps<{
  name: string
  description: string
  total: number
  categoryCount: number
  category: string
  categoryIcon: string
}>()

const search = defineModel<string>('search', { required: true })

// 同一路由切库时组件实例会复用，首字母必须跟着 props 走，不能用一次性常量
const initial = computed(() => props.name.charAt(0).toUpperCase())
</script>

<template>
  <!-- ─── 大头部：仅“全部分类”展示 ─── -->
  <header v-if="!category" class="chart-library-header">
    <div class="chart-library-header__brand">
      <div class="chart-library-header__icon">{{ initial }}</div>
      <div class="chart-library-header__title-wrap">
        <h1 class="chart-library-header__title">{{ name }} 图表库</h1>
        <p class="chart-library-header__desc">{{ description }}</p>
      </div>
    </div>

    <div class="chart-library-header__actions">
      <div class="chart-library-header__search">
        <AppIcon icon="ms:search" :size="18" class="chart-library-header__search-icon" />
        <input
          v-model="search"
          type="text"
          class="chart-library-header__search-input"
          placeholder="搜索图表、标签..."
        />
        <button
          v-if="search"
          class="chart-library-header__search-clear"
          aria-label="清空搜索"
          @click="search = ''"
        >
          <AppIcon icon="ms:close" :size="14" />
        </button>
      </div>

      <div class="chart-library-header__stats">
        <div class="chart-library-header__stat">
          <span class="chart-library-header__stat-value">{{ total }}</span>
          <span class="chart-library-header__stat-label">个示例</span>
        </div>
        <div class="chart-library-header__stat">
          <span class="chart-library-header__stat-value">{{ categoryCount }}</span>
          <span class="chart-library-header__stat-label">个分类</span>
        </div>
      </div>
    </div>
  </header>

  <!-- ─── 子分类标题：选中分类后替代大头部 ─── -->
  <div v-else class="chart-library-sub-header">
    <div class="chart-library-sub-header__icon">
      <AppIcon :icon="`ms:${categoryIcon}`" :size="22" />
    </div>
    <h2 class="chart-library-sub-header__title">{{ category }}</h2>
    <span class="chart-library-sub-header__count">{{ total }} 个示例</span>
    <div class="chart-library-sub-header__search">
      <AppIcon icon="ms:search" :size="15" class="chart-library-sub-header__search-icon" />
      <input
        v-model="search"
        type="text"
        class="chart-library-sub-header__search-input"
        :placeholder="`在 ${category} 中搜索...`"
      />
      <button
        v-if="search"
        class="chart-library-sub-header__search-clear"
        aria-label="清空搜索"
        @click="search = ''"
      >
        <AppIcon icon="ms:close" :size="13" />
      </button>
    </div>
  </div>
</template>

<style scoped>
.chart-library-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  flex-wrap: wrap;
  margin-bottom: 28px;
  padding: 24px 0;
  border-bottom: 1px solid rgb(var(--color-border-glass-rgb) / 0.15);
}

.chart-library-header__brand {
  display: flex;
  align-items: center;
  gap: 16px;
}

.chart-library-header__icon {
  width: 52px;
  height: 52px;
  border-radius: var(--radius);
  /* 从“渐变方块 + 白字”改成线框 + 赤陶衬线字母：不再抢标题，也不再出现第二套品牌色 */
  background: rgb(var(--color-surface-rgb));
  border: 1px solid rgb(var(--color-text-rgb) / 0.12);
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-display);
  font-size: 1.6rem;
  font-weight: 600;
  color: rgb(var(--color-primary-rgb));
}

.chart-library-header__title-wrap {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.chart-library-header__title {
  margin: 0;
  font-family: var(--font-display);
  font-size: 1.9rem;
  font-weight: 600;
  letter-spacing: -0.02em;
  /* 去渐变：渐变文字是最典型的“AI 生成感”之一，改为实色后与首页同一套语言 */
  color: rgb(var(--color-text-rgb));
}

.chart-library-header__desc {
  margin: 0;
  font-size: 0.85rem;
  color: rgb(var(--color-text-secondary-rgb));
  max-width: 420px;
  line-height: 1.5;
}

.chart-library-header__actions {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 14px;
  flex: 1;
  min-width: 280px;
}

.chart-library-header__search {
  position: relative;
  display: flex;
  align-items: center;
  width: 100%;
  max-width: 420px;
}

.chart-library-header__search-icon {
  position: absolute;
  left: 14px;
  top: 50%;
  transform: translateY(-50%);
  color: rgb(var(--color-text-secondary-rgb));
  pointer-events: none;
}

.chart-library-header__search-input {
  width: 100%;
  height: 42px;
  padding: 0 42px 0 44px;
  border: 1px solid rgb(var(--color-text-rgb) / 0.08);
  border-radius: var(--radius);
  background: rgb(var(--color-surface-rgb));
  color: rgb(var(--color-text-rgb));
  font-family: var(--font-body);
  font-size: 0.95rem;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease,
    background-color 0.2s ease;
}

.chart-library-header__search-input:focus {
  outline: none;
  border-color: rgb(var(--color-primary-rgb));
  box-shadow: 0 0 0 3px rgb(var(--color-primary-rgb) / 0.15);
}

.chart-library-header__search-input::placeholder {
  color: rgb(var(--color-text-secondary-rgb));
}

.chart-library-header__search-clear {
  position: absolute;
  right: 8px;
  top: 50%;
  transform: translateY(-50%);
  width: 26px;
  height: 26px;
  border: none;
  border-radius: 50%;
  background: rgb(var(--color-text-secondary-rgb) / 0.15);
  color: rgb(var(--color-text-rgb));
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition:
    background-color 0.15s ease,
    color 0.15s ease;
}

.chart-library-header__search-clear:hover {
  background: rgb(var(--color-primary-rgb) / 0.2);
  color: rgb(var(--color-primary-rgb));
}

.chart-library-header__stats {
  display: flex;
  align-items: center;
  gap: 24px;
}

.chart-library-header__stat {
  display: flex;
  align-items: center;
  gap: 6px;
}

.chart-library-header__stat-value {
  font-family: var(--font-mono);
  font-weight: 600;
  color: rgb(var(--color-primary-rgb));
}

.chart-library-header__stat-label {
  font-size: 0.85rem;
  color: rgb(var(--color-text-secondary-rgb));
}

/* ─── Sub-category Header ─── */
.chart-library-sub-header {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 28px;
  padding-bottom: 18px;
  border-bottom: 1px solid rgb(var(--color-border-glass-rgb) / 0.12);
}

/* 分类态紧凑搜索：占据剩余空间靠右，规格小于"全部"态的大头部搜索 */
.chart-library-sub-header__search {
  position: relative;
  display: flex;
  align-items: center;
  margin-left: auto;
  width: 260px;
}

.chart-library-sub-header__search-icon {
  position: absolute;
  left: 12px;
  color: rgb(var(--color-text-secondary-rgb));
  pointer-events: none;
}

.chart-library-sub-header__search-input {
  width: 100%;
  height: 34px;
  padding: 0 32px 0 34px;
  border: 1px solid rgb(var(--color-text-rgb) / 0.08);
  border-radius: var(--radius);
  background: rgb(var(--color-surface-rgb));
  color: rgb(var(--color-text-rgb));
  font-family: var(--font-body);
  font-size: 0.85rem;
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}

.chart-library-sub-header__search-input:focus {
  outline: none;
  border-color: rgb(var(--color-primary-rgb) / 0.5);
}

.chart-library-sub-header__search-clear {
  position: absolute;
  right: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border: none;
  border-radius: 50%;
  background: rgb(var(--color-text-rgb) / 0.08);
  color: rgb(var(--color-text-secondary-rgb));
  cursor: pointer;
}

.chart-library-sub-header__icon {
  width: 42px;
  height: 42px;
  border-radius: var(--radius);
  background: rgb(var(--color-surface-rgb));
  border: 1px solid rgb(var(--color-text-rgb) / 0.1);
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgb(var(--color-primary-rgb));
  flex-shrink: 0;
}

.chart-library-sub-header__title {
  margin: 0;
  font-family: var(--font-display);
  font-size: 1.4rem;
  font-weight: 600;
  color: rgb(var(--color-text-rgb));
}

.chart-library-sub-header__count {
  font-family: var(--font-mono);
  font-size: 0.82rem;
  color: rgb(var(--color-text-secondary-rgb));
  margin-left: auto;
}

@media (max-width: 768px) {
  .chart-library-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 18px;
  }

  .chart-library-header__actions {
    width: 100%;
    align-items: stretch;
    min-width: auto;
  }

  .chart-library-header__search {
    max-width: none;
  }

  .chart-library-header__stats {
    justify-content: flex-start;
  }
}

@media (max-width: 480px) {
  .chart-library-header {
    padding: 18px 0;
  }

  .chart-library-header__icon {
    width: 42px;
    height: 42px;
    font-size: 1.25rem;
  }

  .chart-library-header__title {
    font-size: 1.3rem;
  }

  .chart-library-header__stats {
    gap: 16px;
    flex-wrap: wrap;
  }
}
</style>
