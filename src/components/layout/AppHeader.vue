<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AppIcon from '@/components/common/AppIcon.vue'
import { theme, useTheme } from '@/composables/useTheme'

const route = useRoute()
const { toggleTheme } = useTheme()

interface NavItem {
  label: string
  to: string
  icon: string
  /** 前缀匹配（子路由同亮）；无 prefix 时精确匹配 */
  prefix?: string
}

const navs: NavItem[] = [
  { label: '首页', to: '/', icon: 'ms:dashboard' },
  { label: '图表库', to: '/charts/echarts', icon: 'ms:bar_chart', prefix: '/charts' },
  { label: '大屏', to: '/bigscreen', icon: 'ms:monitor', prefix: '/bigscreen' },
]

const isActive = (item: NavItem) =>
  item.prefix ? route.path.startsWith(item.prefix) : route.path === item.to

const headerVisible = computed(() => !route.meta.hideHeader)

/** 切换按钮图标：当前暗色显示"切到亮色"，反之亦然 */
const themeIcon = computed(() => (theme.value === 'dark' ? 'ms:light_mode' : 'ms:dark_mode'))
const themeLabel = computed(() => (theme.value === 'dark' ? '切换到亮色主题' : '切换到暗黑主题'))
</script>

<template>
  <header v-if="headerVisible" class="app-header">
    <div class="app-header__inner">
      <RouterLink to="/" class="app-header__brand">
        <span class="app-header__brand-text">DevCanvas</span>
        <span class="app-header__brand-sub">Dataviz</span>
      </RouterLink>
      <div class="app-header__right">
        <nav class="app-header__nav">
          <RouterLink
            v-for="item in navs"
            :key="item.to"
            :to="item.to"
            class="app-header__link"
            :class="{ 'app-header__link--active': isActive(item) }"
          >
            <AppIcon :icon="item.icon" :size="16" />
            {{ item.label }}
          </RouterLink>
        </nav>
        <span class="app-header__divider" aria-hidden="true" />
        <button
          class="app-header__theme-btn"
          type="button"
          :title="themeLabel"
          :aria-label="themeLabel"
          @click="toggleTheme()"
        >
          <AppIcon :icon="themeIcon" :size="18" />
        </button>
      </div>
    </div>
  </header>
</template>

<style scoped>
.app-header {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  height: var(--header-height);
  z-index: 50;
  background: rgb(var(--color-surface-rgb) / 0.8);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border-bottom: 1px solid rgb(var(--color-border-glass-rgb) / 0.1);
}

.app-header__inner {
  max-width: 1440px;
  margin: 0 auto;
  height: 100%;
  padding: 0 var(--space-8);
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.app-header__brand {
  display: flex;
  align-items: baseline;
  gap: 6px;
  text-decoration: none;
}

.app-header__brand-text {
  font-family: var(--font-heading);
  font-size: 1.125rem;
  font-weight: 700;
  color: rgb(var(--color-text-rgb));
}

.app-header__brand-sub {
  font-family: var(--font-heading);
  font-size: 0.875rem;
  font-weight: 600;
  color: rgb(var(--color-primary-rgb));
}

.app-header__nav {
  display: flex;
  align-items: center;
  gap: var(--space-2);
}

.app-header__right {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.app-header__divider {
  width: 1px;
  height: 20px;
  background: rgb(var(--color-border-glass-rgb) / 0.25);
}

.app-header__theme-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 8px;
  border: 1px solid rgb(var(--color-border-glass-rgb) / 0.15);
  background: transparent;
  color: rgb(var(--color-text-secondary-rgb));
  cursor: pointer;
  transition:
    color 0.2s ease,
    background-color 0.2s ease,
    border-color 0.2s ease,
    transform 0.2s ease;
}

.app-header__theme-btn:hover {
  color: rgb(var(--color-primary-rgb));
  background: rgb(var(--color-primary-rgb) / 0.1);
  border-color: rgb(var(--color-primary-rgb) / 0.3);
  transform: rotate(15deg);
}

.app-header__link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 16px;
  border-radius: 8px;
  font-size: 0.875rem;
  color: rgb(var(--color-text-secondary-rgb));
  text-decoration: none;
  transition:
    color 0.2s ease,
    background-color 0.2s ease;
}

.app-header__link:hover {
  color: rgb(var(--color-text-rgb));
  background: rgb(var(--color-border-glass-rgb) / 0.08);
}

.app-header__link--active {
  color: rgb(var(--color-primary-rgb));
  background: rgb(var(--color-primary-rgb) / 0.1);
}
</style>
