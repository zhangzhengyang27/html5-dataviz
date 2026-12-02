<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import AppIcon from '@/components/common/AppIcon.vue'
import CategoryChips from '@/components/common/CategoryChips.vue'
import { bigscreenList } from '@/config/bigscreenData'
import { CHART_LIBRARIES } from '@/config/chartLibraries'
import { CHART_LIBRARY_COUNTS } from '@/config/chartLibraryCounts'

interface VisualModule {
  id: string
  title: string
  description: string
  icon: string
  route: string
  stats: string
  tags: string[]
  accent: 'primary' | 'secondary' | 'tertiary' | 'error'
  /** 是否禁用（即将上线等状态，不可点击） */
  disabled?: boolean
}

/** 各图表库的首页装饰信息（icon/tags/accent），数据本体在 chartLibraries + manifest。 */
const LIBRARY_HOME_META: Record<string, { icon: string; tags: string[]; accent: VisualModule['accent'] }> = {
  echarts: { icon: 'ms:bar_chart', tags: ['ECharts', 'GL/3D', '地理可视化'], accent: 'secondary' },
  antv: { icon: 'ms:insert_chart', tags: ['AntV', 'G2Plot', '关系图'], accent: 'tertiary' },
  three: { icon: 'ms:view_in_ar', tags: ['Three.js', 'GLSL', '课程序列'], accent: 'error' },
  webgl: { icon: 'ms:grid_on', tags: ['原生 WebGL', '图形学', '创作编码'], accent: 'error' },
  cesium: { icon: 'ms:public', tags: ['Cesium', '三维地球', '3D Tiles'], accent: 'primary' },
}

/** 库卡片计数来自生成文件：首页不再为 5 个数字加载 415KB manifest。 */
const libraryCount = (id: string) => CHART_LIBRARY_COUNTS[id] ?? 0

/** three 库拆成主库/WebGPU/课程/XR 四段，卡片上一次性说清，避免“400 个示例”被误读为总量。 */
const libraryStats = (id: string) =>
  id === 'three'
    ? `${libraryCount('three')} 示例 · ${libraryCount('threeWebgpu')} WebGPU · ${libraryCount('threeCourse')} 课程 · ${libraryCount('threeXr')} XR`
    : `${libraryCount(id)} 个示例`

/** 大屏卡 + 各图表库卡：库列表变化时首页自动联动（单一真源 = chartLibraries.ts）。 */
const modules: VisualModule[] = [
  {
    id: 'bigscreen',
    title: '大屏可视化',
    description: '企业级数据大屏、行业监控、3D 可视化与实时数据展示模板集合。',
    icon: 'ms:desktop_windows',
    route: '/bigscreen',
    stats: `${bigscreenList.length} 个大屏模板`,
    tags: ['大屏', '指挥中心', '3D'],
    accent: 'primary',
  },
  ...CHART_LIBRARIES.map((lib) => ({
    id: `lib-${lib.id}`,
    title: lib.name,
    description: lib.description,
    icon: LIBRARY_HOME_META[lib.id]?.icon ?? 'ms:bar_chart',
    route: `/charts/${lib.id}`,
    stats: libraryStats(lib.id),
    tags: LIBRARY_HOME_META[lib.id]?.tags ?? ['示例集合'],
    accent: LIBRARY_HOME_META[lib.id]?.accent ?? ('secondary' as const),
  })),
]
const router = useRouter()

function handleCardClick(event: MouseEvent, route: string, disabled?: boolean) {
  if (disabled) {
    event.preventDefault()
    return
  }
  // 保留 ⌘/Ctrl/Shift/中键的系统默认行为，卡片可以用新标签页打开
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
  event.preventDefault()
  router.push(route)
}

function handleCardKeydown(e: KeyboardEvent, route: string, disabled?: boolean) {
  if (disabled) return
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    router.push(route)
  }
}

/** CategoryChips 当前选中分类。 */
const selectedCategory = ref<string>('all')

/** chip 选项（按 accent 区分）。 */
const categoryItems = computed(() => [
  { value: 'all', label: '全部模块', accent: 'primary' as const, count: modules.length },
  ...modules.map((m) => ({
    value: m.id,
    label: m.title,
    accent: m.accent,
    icon: m.icon,
  })),
])

/** 过滤后的模块。 */
const filteredModules = computed(() => {
  if (selectedCategory.value === 'all') return modules
  return modules.filter((m) => m.id === selectedCategory.value)
})
</script>

<template>
  <div class="dataviz-home">
    <header class="dataviz-home__hero">
      <div class="dataviz-home__hero-content">
        <p class="dataviz-home__eyebrow">
          <span class="eyebrow-dot" />
          DATA VISUALIZATION
        </p>
        <h1 class="dataviz-home__title">数据 <span class="text-gradient-mixed">可视化</span></h1>
        <p class="dataviz-home__desc">
          汇聚大屏展示、图表库与交互式可视化方案，覆盖政务、工业、金融、生态等多行业场景。
        </p>
      </div>
    </header>

    <main class="dataviz-home__main">
      <!-- 分类筛选 chips（Stitch 设计语言） -->
      <div class="dataviz-home__chips">
        <CategoryChips v-model="selectedCategory" :items="categoryItems" />
      </div>

      <div class="dataviz-home__grid">
        <a
          v-for="module in filteredModules"
          :key="module.id"
          :href="module.disabled ? undefined : module.route"
          :class="[
            'dataviz-home__card',
            `dataviz-home__card--${module.accent}`,
            { 'dataviz-home__card--disabled': module.disabled },
          ]"
          :tabindex="module.disabled ? -1 : undefined"
          :aria-disabled="module.disabled || undefined"
          @click="handleCardClick($event, module.route, module.disabled)"
          @keydown="handleCardKeydown($event, module.route, module.disabled)"
        >
          <!-- Stitch 风格的浮层彩色发光球 -->
          <div class="dataviz-home__card-glow" aria-hidden="true" />
          <span class="dataviz-home__card-bar" aria-hidden="true" />
          <div class="dataviz-home__card-icon">
            <AppIcon :icon="module.icon" :size="32" />
          </div>
          <div class="dataviz-home__card-body">
            <div class="dataviz-home__card-meta">
              <h2 class="dataviz-home__card-title">{{ module.title }}</h2>
              <span class="dataviz-home__card-stats">{{ module.stats }}</span>
            </div>
            <p class="dataviz-home__card-desc">{{ module.description }}</p>
            <div class="dataviz-home__card-tags">
              <span v-for="tag in module.tags" :key="tag" class="dataviz-home__card-tag">
                {{ tag }}
              </span>
            </div>
            <div class="dataviz-home__card-action">
              <span>{{ module.disabled ? '敬请期待' : '进入模块' }}</span>
              <AppIcon v-if="!module.disabled" icon="ms:arrow_forward" :size="16" />
              <AppIcon v-else icon="ms:schedule" :size="14" />
            </div>
          </div>
        </a>
      </div>
    </main>

    <footer class="dataviz-home__footer">
      <p class="dataviz-home__footer-brand">DevCanvas Dataviz · 本地化示例库</p>
      <p class="dataviz-home__footer-note">
        示例版权归 ECharts、AntV、Three.js、WebGL 与 Cesium 原作者所有，本项目仅用于学习与展示。
      </p>
    </footer>
  </div>
</template>

<style scoped>
.dataviz-home {
  min-height: calc(100vh - var(--header-height));
  background: rgb(var(--color-background-rgb));
  color: rgb(var(--color-text-rgb));
}

.dataviz-home__hero {
  padding: 64px 32px 40px;
  background:
    radial-gradient(circle at top right, rgb(var(--color-primary-rgb) / 0.08) 0%, transparent 45%),
    linear-gradient(180deg, rgb(var(--color-surface-dim-rgb) / 0.4) 0%, transparent 100%);
  border-bottom: 1px solid rgb(var(--color-border-glass-rgb) / var(--color-border-glass-alpha, 1));
}

.dataviz-home__hero-content {
  max-width: 1280px;
  margin: 0 auto;
}

.dataviz-home__eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 14px;
  margin: 0 0 20px;
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: rgb(var(--color-primary-rgb));
  background: rgb(var(--color-primary-rgb) / 0.12);
  border: 1px solid rgb(var(--color-primary-rgb) / 0.25);
  border-radius: 999px;
}

.dataviz-home__eyebrow .eyebrow-dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: currentColor;
  box-shadow: 0 0 8px currentColor;
}

.dataviz-home__title {
  margin: 0 0 16px;
  font-family: var(--font-heading);
  font-size: clamp(2rem, 4vw, 3rem);
  font-weight: 700;
  letter-spacing: -0.03em;
  color: rgb(var(--color-text-rgb));
}

.dataviz-home__title :deep(.text-gradient-mixed) {
  filter: drop-shadow(0 0 18px rgb(var(--color-primary-rgb) / 0.4));
}

.dataviz-home__desc {
  margin: 0;
  max-width: 640px;
  font-size: 1rem;
  line-height: 1.7;
  color: rgb(var(--color-text-secondary-rgb) / 0.8);
}

.dataviz-home__main {
  max-width: 1280px;
  margin: 0 auto;
  padding: 32px 32px 80px;
}

.dataviz-home__chips {
  margin-bottom: 32px;
}

.dataviz-home__grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 20px;
}

.dataviz-home__card {
  position: relative;
  display: flex;
  color: inherit;
  text-decoration: none;
  gap: 20px;
  padding: 28px 24px 24px 28px;
  border-radius: var(--radius-lg);
  background: rgb(var(--color-surface-glass-rgb) / var(--color-surface-glass-alpha, 1));
  border: 1px solid rgb(var(--color-border-glass-rgb) / var(--color-border-glass-alpha, 1));
  overflow: hidden;
  cursor: pointer;
  transition:
    transform 0.25s ease,
    box-shadow 0.25s ease,
    border-color 0.25s ease,
    background 0.25s ease;
}

.dataviz-home__card-bar {
  position: absolute;
  top: 0;
  left: 0;
  bottom: 0;
  width: 4px;
  background: linear-gradient(
    180deg,
    rgb(var(--color-primary-rgb)),
    rgb(var(--color-primary-rgb) / 0.25)
  );
  transition: width 0.25s ease;
  z-index: 1;
}

/* ─── Stitch 风格浮层彩色发光球 ────────────────────────────────────────── */
.dataviz-home__card-glow {
  position: absolute;
  top: -64px;
  right: -64px;
  width: 220px;
  height: 220px;
  background: radial-gradient(
    circle,
    rgb(var(--color-primary-rgb) / 0.16) 0%,
    rgb(var(--color-primary-rgb) / 0.04) 40%,
    transparent 70%
  );
  filter: blur(40px);
  pointer-events: none;
  transition:
    background 0.4s ease,
    transform 0.4s ease;
}

.dataviz-home__card--secondary .dataviz-home__card-glow {
  background: radial-gradient(
    circle,
    rgb(var(--color-secondary-rgb) / 0.16) 0%,
    rgb(var(--color-secondary-rgb) / 0.04) 40%,
    transparent 70%
  );
}

.dataviz-home__card--tertiary .dataviz-home__card-glow {
  background: radial-gradient(
    circle,
    rgb(var(--color-tertiary-rgb) / 0.18) 0%,
    rgb(var(--color-tertiary-rgb) / 0.05) 40%,
    transparent 70%
  );
}

.dataviz-home__card--error .dataviz-home__card-glow {
  background: radial-gradient(
    circle,
    rgb(var(--color-error-rgb) / 0.16) 0%,
    rgb(var(--color-error-rgb) / 0.04) 40%,
    transparent 70%
  );
}

.dataviz-home__card:hover .dataviz-home__card-glow {
  transform: scale(1.15);
  background: radial-gradient(
    circle,
    rgb(var(--color-primary-rgb) / 0.28) 0%,
    rgb(var(--color-primary-rgb) / 0.08) 40%,
    transparent 70%
  );
}

.dataviz-home__card--secondary:hover .dataviz-home__card-glow {
  background: radial-gradient(
    circle,
    rgb(var(--color-secondary-rgb) / 0.28) 0%,
    rgb(var(--color-secondary-rgb) / 0.08) 40%,
    transparent 70%
  );
}

.dataviz-home__card--tertiary:hover .dataviz-home__card-glow {
  background: radial-gradient(
    circle,
    rgb(var(--color-tertiary-rgb) / 0.32) 0%,
    rgb(var(--color-tertiary-rgb) / 0.1) 40%,
    transparent 70%
  );
}

.dataviz-home__card--error:hover .dataviz-home__card-glow {
  background: radial-gradient(
    circle,
    rgb(var(--color-error-rgb) / 0.28) 0%,
    rgb(var(--color-error-rgb) / 0.08) 40%,
    transparent 70%
  );
}

.dataviz-home__card--secondary .dataviz-home__card-bar {
  background: linear-gradient(
    180deg,
    rgb(var(--color-secondary-rgb)),
    rgb(var(--color-secondary-rgb) / 0.25)
  );
}

.dataviz-home__card--tertiary .dataviz-home__card-bar {
  background: linear-gradient(
    180deg,
    rgb(var(--color-tertiary-rgb)),
    rgb(var(--color-tertiary-rgb) / 0.25)
  );
}

.dataviz-home__card--error .dataviz-home__card-bar {
  background: linear-gradient(
    180deg,
    rgb(var(--color-error-rgb)),
    rgb(var(--color-error-rgb) / 0.25)
  );
}

.dataviz-home__card:hover {
  transform: translateY(-3px);
  border-color: rgb(var(--color-primary-rgb) / 0.3);
  background: rgb(var(--color-surface-glass-rgb) / 0.6);
  box-shadow:
    var(--shadow-card-hover),
    0 0 0 1px rgb(var(--color-primary-rgb) / 0.08),
    0 0 32px rgb(var(--color-primary-rgb) / 0.14);
}

.dataviz-home__card:hover .dataviz-home__card-bar {
  width: 8px;
}

/* ─── Disabled state ───────────────────────────────────────────────────── */
.dataviz-home__card--disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

.dataviz-home__card--disabled:hover {
  transform: none;
  border-color: rgb(var(--color-border-glass-rgb) / var(--color-border-glass-alpha, 1));
  background: rgb(var(--color-surface-glass-rgb) / var(--color-surface-glass-alpha, 1));
  box-shadow: none;
}

.dataviz-home__card--disabled:hover .dataviz-home__card-bar {
  width: 4px;
}

.dataviz-home__card--disabled:hover .dataviz-home__card-glow {
  transform: none;
}

.dataviz-home__card--disabled .dataviz-home__card-action {
  color: rgb(var(--color-text-secondary-rgb) / 0.65);
}

.dataviz-home__card-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  flex-shrink: 0;
  border-radius: var(--radius-md);
  background: rgb(var(--color-primary-rgb) / 0.1);
  color: rgb(var(--color-primary-rgb));
}

.dataviz-home__card--secondary .dataviz-home__card-icon {
  background: rgb(var(--color-secondary-rgb) / 0.12);
  color: rgb(var(--color-secondary-rgb));
}

.dataviz-home__card--tertiary .dataviz-home__card-icon {
  background: rgb(var(--color-tertiary-rgb) / 0.12);
  color: rgb(var(--color-tertiary-rgb));
}

.dataviz-home__card--error .dataviz-home__card-icon {
  background: rgb(var(--color-error-rgb) / 0.12);
  color: rgb(var(--color-error-rgb));
}

.dataviz-home__card-body {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
}

.dataviz-home__card-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}

.dataviz-home__card-title {
  margin: 0;
  font-family: var(--font-heading);
  font-size: 1.25rem;
  font-weight: 700;
  color: rgb(var(--color-text-rgb));
}

.dataviz-home__card-stats {
  flex-shrink: 0;
  padding: 4px 10px;
  border-radius: 999px;
  background: rgb(var(--color-surface-variant-rgb) / 0.5);
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  font-weight: 600;
  color: rgb(var(--color-text-secondary-rgb) / 0.85);
}

.dataviz-home__card-desc {
  margin: 0 0 14px;
  font-size: 0.9375rem;
  line-height: 1.6;
  color: rgb(var(--color-text-secondary-rgb) / 0.75);
  flex: 1;
}

.dataviz-home__card-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 18px;
}

.dataviz-home__card-tag {
  display: inline-flex;
  align-items: center;
  padding: 3px 10px;
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  color: rgb(var(--color-text-secondary-rgb));
  background: rgb(var(--m3-outline-variant-rgb) / 0.25);
  border-radius: 999px;
}

.dataviz-home__card-action {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 0.875rem;
  font-weight: 600;
  color: rgb(var(--color-primary-rgb));
  transition: gap 0.2s ease;
}

.dataviz-home__card:hover .dataviz-home__card-action {
  gap: 12px;
}

/* ─── 2026-12 Bento 重构 ────────────────────────────────────────────────────
 * 旧版 6 条通栏长卡 + 4 套强调色，一屏只能看到 3 个模块；改为 2×3 紧凑网格，
 * 统一主色、去掉左侧色条与大面积光斑，信息密度和品牌一致性优先。
 */
.dataviz-home__hero {
  padding: 48px 32px 32px;
}

.dataviz-home__grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.dataviz-home__card {
  flex-direction: column;
  gap: 16px;
  min-height: 232px;
  padding: 22px;
  border-radius: 20px;
  background: rgb(var(--color-surface-rgb) / 0.72);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
}

.dataviz-home__card-bar,
.dataviz-home__card-glow {
  display: none;
}

.dataviz-home__card-icon {
  width: 44px;
  height: 44px;
  border-radius: 12px;
}

.dataviz-home__card--secondary .dataviz-home__card-icon,
.dataviz-home__card--tertiary .dataviz-home__card-icon,
.dataviz-home__card--error .dataviz-home__card-icon {
  background: rgb(var(--color-primary-rgb) / 0.1);
  color: rgb(var(--color-primary-rgb));
}

.dataviz-home__card-meta {
  margin-bottom: 8px;
}

.dataviz-home__card-title {
  font-size: 1.08rem;
}

.dataviz-home__card-stats {
  padding: 3px 8px;
  font-size: 0.65rem;
}

.dataviz-home__card-desc {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  margin-bottom: 12px;
  font-size: 0.82rem;
  line-height: 1.55;
}

.dataviz-home__card-tags {
  gap: 5px;
  margin-bottom: 14px;
}

.dataviz-home__card-tag {
  padding: 2px 8px;
  font-size: 0.62rem;
}

.dataviz-home__card-action {
  margin-top: auto;
  font-size: 0.8rem;
}

.dataviz-home__card:hover {
  transform: translateY(-2px);
  border-color: rgb(var(--color-primary-rgb) / 0.24);
  background: rgb(var(--color-surface-rgb) / 0.9);
  box-shadow: var(--shadow-card-hover);
}

.dataviz-home__footer {
  max-width: 1280px;
  margin: 0 auto;
  padding: 24px 32px 36px;
  border-top: 1px solid rgb(var(--color-border-glass-rgb) / 0.12);
  color: rgb(var(--color-text-secondary-rgb));
}

.dataviz-home__footer-brand {
  margin: 0 0 4px;
  font-size: 0.8rem;
  font-weight: 600;
}

.dataviz-home__footer-note {
  margin: 0;
  font-size: 0.72rem;
  line-height: 1.6;
  opacity: 0.75;
}

@media (max-width: 900px) {
  .dataviz-home__hero {
    padding: 40px 20px 26px;
  }

  .dataviz-home__grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }

  .dataviz-home__card {
    min-height: 0;
    padding: 18px;
  }

  .dataviz-home__card-desc {
    -webkit-line-clamp: 3;
  }

  .dataviz-home__footer {
    padding: 20px 20px 28px;
  }
}
</style>
