<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import AppIcon from '@/components/common/AppIcon.vue'
import ScenarioGrid from '@/components/home/ScenarioGrid.vue'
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
  /** 该模块下可浏览的条目总数，用于筛选条右侧的计数 */
  count: number
  tags: string[]
  /** 是否禁用（即将上线等状态，不可点击） */
  disabled?: boolean
}

/** 各图表库的首页装饰信息（icon/tags），数据本体在 chartLibraries + manifest。 */
const LIBRARY_HOME_META: Record<string, { icon: string; tags: string[] }> = {
  echarts: { icon: 'ms:bar_chart', tags: ['ECharts', 'GL/3D', '地理可视化'] },
  antv: { icon: 'ms:insert_chart', tags: ['AntV', 'G2Plot', '关系图'] },
  three: { icon: 'ms:view_in_ar', tags: ['Three.js', 'GLSL', '课程序列'] },
  webgl: { icon: 'ms:grid_on', tags: ['原生 WebGL', '图形学', '创作编码'] },
  cesium: { icon: 'ms:public', tags: ['Cesium', '三维地球', '3D Tiles'] },
}

/** 库卡片计数来自生成文件：首页不再为 5 个数字加载 415KB manifest。 */
const libraryCount = (id: string) => CHART_LIBRARY_COUNTS[id] ?? 0

/** three 由主库 + WebGPU + 课程 + XR 四段组成，卡片上分开写，避免把 400 误读成总量。 */
const libraryStats = (id: string) =>
  id === 'three'
    ? `${libraryCount('three')} 示例 · ${libraryCount('threeWebgpu')} WebGPU · ${libraryCount('threeCourse')} 课程 · ${libraryCount('threeXr')} XR`
    : `${libraryCount(id)} 个示例`

/** three 的可浏览总量（四段之和），用于筛选条计数 */
const libraryTotal = (id: string) =>
  id === 'three'
    ? libraryCount('three') +
      libraryCount('threeWebgpu') +
      libraryCount('threeCourse') +
      libraryCount('threeXr')
    : libraryCount(id)

/** 大屏卡 + 各图表库卡：库列表变化时首页自动联动（单一真源 = chartLibraries.ts）。 */
const modules: VisualModule[] = [
  {
    id: 'bigscreen',
    title: '大屏可视化',
    description: '企业级数据大屏、行业监控、3D 可视化与实时数据展示模板集合。',
    icon: 'ms:desktop_windows',
    route: '/bigscreen',
    stats: `${bigscreenList.length} 个大屏模板`,
    count: bigscreenList.length,
    tags: ['大屏', '指挥中心', '3D'],
  },
  ...CHART_LIBRARIES.map((lib) => ({
    id: `lib-${lib.id}`,
    title: lib.name,
    description: lib.description,
    icon: LIBRARY_HOME_META[lib.id]?.icon ?? 'ms:bar_chart',
    route: `/charts/${lib.id}`,
    stats: libraryStats(lib.id),
    count: libraryTotal(lib.id),
    tags: LIBRARY_HOME_META[lib.id]?.tags ?? ['示例集合'],
  })),
]

/** 全站示例总数（three 的四段不能漏，否则与 meta description 的数字对不上） */
const totalExamples = computed(
  () => libraryTotal('echarts') + libraryTotal('antv') + libraryTotal('three') + libraryTotal('webgl') + libraryTotal('cesium')
)

/** Hero 右侧的实例图：取第一张大屏缩略图，作为“成品长什么样”的直观样本 */
const heroSpecimen = computed(() => bigscreenList[0] ?? null)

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

/** 当前选中的模块，'all' 表示全部 */
const selectedCategory = ref<string>('all')

/** 筛选条选项：全部 + 6 个模块，计数直接可读 */
const categoryItems = computed(() => [
  { value: 'all', label: '全部', count: modules.length },
  ...modules.map((m) => ({ value: m.id, label: m.title, count: m.count })),
])

/** 过滤后的模块。 */
const filteredModules = computed(() => {
  if (selectedCategory.value === 'all') return modules
  return modules.filter((m) => m.id === selectedCategory.value)
})
</script>

<template>
  <div class="dataviz-home">
    <header class="home-hero">
      <div class="home-hero__inner">
        <div class="home-hero__copy">
          <p class="home-hero__eyebrow">
            <span class="home-hero__rule" aria-hidden="true" />
            Data Visualization · 2026
          </p>
          <h1 class="home-hero__title">
            数据可视化<span class="home-hero__title-dot" aria-hidden="true">.</span>
          </h1>
          <p class="home-hero__desc">
            汇聚大屏展示、图表库与交互式可视化方案，覆盖政务、工业、金融、生态等多行业场景。
          </p>

          <dl class="home-hero__stats">
            <div>
              <dt>示例</dt>
              <dd>{{ totalExamples }}</dd>
            </div>
            <div>
              <dt>图表库</dt>
              <dd>{{ CHART_LIBRARIES.length }}</dd>
            </div>
            <div>
              <dt>大屏</dt>
              <dd>{{ bigscreenList.length }}</dd>
            </div>
          </dl>
        </div>

        <figure v-if="heroSpecimen" class="home-hero__specimen">
          <img
            :src="heroSpecimen.thumbnail"
            :alt="`${heroSpecimen.title} 预览`"
            loading="eager"
            decoding="async"
          />
          <figcaption>
            <span class="home-hero__specimen-label">Specimen</span>
            {{ heroSpecimen.title }}
          </figcaption>
        </figure>
      </div>
    </header>

    <main class="home-main">
      <ScenarioGrid />

      <div class="home-main__head">
        <h2 class="home-main__title">模块索引</h2>

        <div class="home-tabs" role="tablist" aria-label="按模块筛选">
          <button
            v-for="item in categoryItems"
            :key="item.value"
            type="button"
            role="tab"
            class="home-tab"
            :class="{ 'is-active': selectedCategory === item.value }"
            :aria-selected="selectedCategory === item.value"
            @click="selectedCategory = item.value"
          >
            {{ item.label }}
            <span class="home-tab__count">{{ item.count }}</span>
          </button>
        </div>
      </div>

      <div class="home-grid">
        <a
          v-for="(module, index) in filteredModules"
          :key="module.id"
          :href="module.disabled ? undefined : module.route"
          :class="['home-card', { 'home-card--disabled': module.disabled }]"
          :tabindex="module.disabled ? -1 : undefined"
          :aria-disabled="module.disabled || undefined"
          @click="handleCardClick($event, module.route, module.disabled)"
          @keydown="handleCardKeydown($event, module.route, module.disabled)"
        >
          <div class="home-card__top">
            <span class="home-card__index">{{ String(index + 1).padStart(2, '0') }}</span>
            <AppIcon
              v-if="!module.disabled"
              icon="ms:arrow_forward"
              :size="18"
              class="home-card__arrow"
            />
            <AppIcon v-else icon="ms:schedule" :size="16" class="home-card__arrow" />
          </div>

          <h3 class="home-card__title">{{ module.title }}</h3>
          <p class="home-card__desc">{{ module.description }}</p>

          <ul class="home-card__tags">
            <li v-for="tag in module.tags" :key="tag">{{ tag }}</li>
          </ul>

          <div class="home-card__foot">
            <span class="home-card__stats">{{ module.stats }}</span>
            <span v-if="module.disabled" class="home-card__state">敬请期待</span>
          </div>
        </a>
      </div>
    </main>

    <footer class="home-footer">
      <p class="home-footer__brand">DevCanvas Dataviz · 本地化示例库</p>
      <p class="home-footer__note">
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

/* ─── Hero：编辑式左文右图，靠留白与字号建立层级，不用胶囊徽章 / 渐变字 ─── */
.home-hero {
  border-bottom: 1px solid rgb(var(--color-text-rgb) / 0.08);
  background:
    radial-gradient(1100px 420px at 8% -30%, rgb(var(--color-primary-rgb) / 0.07), transparent 62%);
}

.home-hero__inner {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 380px;
  gap: 64px;
  align-items: end;
  max-width: 1280px;
  margin: 0 auto;
  padding: 76px 32px 56px;
}

.home-hero__eyebrow {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 0 0 26px;
  font-family: var(--font-mono);
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: rgb(var(--color-text-secondary-rgb));
}

.home-hero__rule {
  width: 28px;
  height: 1px;
  background: rgb(var(--color-primary-rgb));
}

.home-hero__title {
  margin: 0 0 22px;
  font-family: var(--font-display);
  font-size: clamp(2.75rem, 5.6vw, 4.25rem);
  font-weight: 500;
  line-height: 1.06;
  letter-spacing: -0.02em;
  text-wrap: balance;
}

.home-hero__title-dot {
  color: rgb(var(--color-primary-rgb));
}

.home-hero__desc {
  max-width: 560px;
  margin: 0;
  font-size: 1.0625rem;
  line-height: 1.7;
  color: rgb(var(--color-text-secondary-rgb));
  text-wrap: pretty;
}

.home-hero__stats {
  display: flex;
  gap: 48px;
  margin: 44px 0 0;
}

.home-hero__stats div {
  display: flex;
  flex-direction: column-reverse;
  gap: 6px;
}

.home-hero__stats dd {
  margin: 0;
  font-family: var(--font-display);
  font-size: 1.9rem;
  font-weight: 500;
  line-height: 1;
  font-variant-numeric: tabular-nums;
}

.home-hero__stats dt {
  font-family: var(--font-mono);
  font-size: 0.65rem;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: rgb(var(--color-text-secondary-rgb) / 0.8);
}

.home-hero__specimen {
  margin: 0;
}

.home-hero__specimen img {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 10;
  object-fit: cover;
  border-radius: 4px;
  border: 1px solid rgb(var(--color-text-rgb) / 0.12);
  box-shadow:
    0 1px 0 rgb(var(--color-text-rgb) / 0.04),
    var(--shadow-lg);
  background: rgb(var(--color-surface-variant-rgb));
}

.home-hero__specimen figcaption {
  display: flex;
  align-items: baseline;
  gap: 10px;
  margin-top: 12px;
  font-size: 0.78rem;
  color: rgb(var(--color-text-secondary-rgb));
}

.home-hero__specimen-label {
  font-family: var(--font-mono);
  font-size: 0.6rem;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: rgb(var(--color-primary-rgb));
}

/* ─── Main ─── */
.home-main {
  max-width: 1280px;
  margin: 0 auto;
  padding: 52px 32px 96px;
}

.home-main__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 4px;
  flex-wrap: wrap;
}

.home-main__title {
  margin: 0;
  font-family: var(--font-display);
  font-size: 1.5rem;
  font-weight: 500;
  letter-spacing: -0.01em;
}

.home-tabs {
  display: flex;
  align-items: baseline;
  gap: 2px;
  overflow-x: auto;
  scrollbar-width: none;
}

.home-tabs::-webkit-scrollbar {
  display: none;
}

.home-tab {
  display: inline-flex;
  align-items: baseline;
  gap: 6px;
  padding: 8px 10px;
  border: 0;
  border-bottom: 1px solid transparent;
  background: none;
  color: rgb(var(--color-text-secondary-rgb));
  font-family: inherit;
  font-size: 0.8rem;
  white-space: nowrap;
  cursor: pointer;
  transition:
    color 0.15s ease,
    border-color 0.15s ease;
}

.home-tab:hover {
  color: rgb(var(--color-text-rgb));
}

.home-tab.is-active {
  color: rgb(var(--color-text-rgb));
  border-bottom-color: rgb(var(--color-primary-rgb));
}

.home-tab__count {
  font-family: var(--font-mono);
  font-size: 0.62rem;
  color: rgb(var(--color-text-secondary-rgb) / 0.7);
  font-variant-numeric: tabular-nums;
}

/* ─── 模块网格：发丝分隔的表格化布局，替代等高等宽的卡片阵列 ─── */
.home-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin-top: 24px;
  border-top: 1px solid rgb(var(--color-text-rgb) / 0.1);
  border-left: 1px solid rgb(var(--color-text-rgb) / 0.1);
}

.home-card {
  position: relative;
  display: flex;
  flex-direction: column;
  min-height: 236px;
  padding: 26px 26px 22px;
  border-right: 1px solid rgb(var(--color-text-rgb) / 0.1);
  border-bottom: 1px solid rgb(var(--color-text-rgb) / 0.1);
  background: rgb(var(--color-surface-rgb) / 0.35);
  color: inherit;
  text-decoration: none;
  transition: background-color 0.2s ease;
}

.home-card:hover {
  background: rgb(var(--color-surface-rgb));
}

.home-card__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 34px;
}

.home-card__index {
  font-family: var(--font-mono);
  font-size: 0.65rem;
  font-weight: 600;
  letter-spacing: 0.1em;
  color: rgb(var(--color-text-secondary-rgb) / 0.65);
  font-variant-numeric: tabular-nums;
}

.home-card__arrow {
  color: rgb(var(--color-text-secondary-rgb) / 0.45);
  transform: translate(-2px, 2px);
  transition:
    color 0.2s ease,
    transform 0.2s ease;
}

.home-card:hover .home-card__arrow {
  color: rgb(var(--color-primary-rgb));
  transform: translate(0, 0);
}

.home-card__title {
  margin: 0 0 8px;
  font-family: var(--font-heading);
  font-size: 1.2rem;
  font-weight: 600;
  letter-spacing: -0.01em;
}

.home-card__desc {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  margin: 0 0 16px;
  font-size: 0.875rem;
  line-height: 1.6;
  color: rgb(var(--color-text-secondary-rgb));
}

.home-card__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 0 14px;
  margin: 0 0 18px;
  padding: 0;
  list-style: none;
  font-family: var(--font-mono);
  font-size: 0.66rem;
  letter-spacing: 0.04em;
  color: rgb(var(--color-text-secondary-rgb) / 0.75);
}

.home-card__tags li::before {
  content: '#';
  margin-right: 2px;
  color: rgb(var(--color-primary-rgb) / 0.65);
}

.home-card__foot {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-top: auto;
  padding-top: 14px;
  border-top: 1px solid rgb(var(--color-text-rgb) / 0.07);
}

.home-card__stats {
  font-family: var(--font-mono);
  font-size: 0.64rem;
  letter-spacing: 0.02em;
  color: rgb(var(--color-text-secondary-rgb) / 0.8);
}

.home-card__state {
  font-size: 0.7rem;
  color: rgb(var(--color-text-secondary-rgb));
}

.home-card--disabled {
  cursor: not-allowed;
  opacity: 0.55;
}

/* ─── Footer ─── */
.home-footer {
  max-width: 1280px;
  margin: 0 auto;
  padding: 26px 32px 40px;
  border-top: 1px solid rgb(var(--color-text-rgb) / 0.08);
  color: rgb(var(--color-text-secondary-rgb));
}

.home-footer__brand {
  margin: 0 0 6px;
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.home-footer__note {
  margin: 0;
  font-size: 0.72rem;
  line-height: 1.6;
  opacity: 0.8;
}

@media (max-width: 1080px) {
  .home-hero__inner {
    grid-template-columns: minmax(0, 1fr) 300px;
    gap: 40px;
  }

  .home-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 900px) {
  .home-hero__inner {
    grid-template-columns: 1fr;
    padding: 44px 20px 36px;
  }

  .home-hero__specimen {
    display: none;
  }

  .home-hero__stats {
    gap: 32px;
    margin-top: 32px;
  }

  .home-main {
    padding: 36px 20px 72px;
  }

  .home-main__head {
    flex-direction: column;
    align-items: flex-start;
    gap: 12px;
  }

  .home-tabs {
    width: 100%;
    padding-bottom: 2px;
    -webkit-mask-image: linear-gradient(90deg, #000 88%, transparent 100%);
    mask-image: linear-gradient(90deg, #000 88%, transparent 100%);
  }

  .home-grid {
    grid-template-columns: 1fr;
  }

  .home-card {
    min-height: 0;
    padding: 20px;
  }

  .home-card__top {
    margin-bottom: 18px;
  }

  .home-footer {
    padding: 22px 20px 32px;
  }
}
</style>
