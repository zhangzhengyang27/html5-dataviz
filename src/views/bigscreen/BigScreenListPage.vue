<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import AppIcon from '@/components/common/AppIcon.vue'
import { bigscreenList, type BigScreenConfig } from '@/config/bigscreenData'
import type { ListFilterState } from '@/types/ui'
import { useResourceFetch } from '@/composables/useResourceFetch'
import { useListFilter } from '@/composables/useListFilter'
import TreeSidebar from '@/components/layout/TreeSidebar.vue'
import type { TreeNode } from '@/components/layout/TreeSidebar.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
import SearchFilterBar from '@/components/layout/SearchFilterBar.vue'
import EmptyState from '@/components/layout/EmptyState.vue'
import TrustBadge from '@/components/common/TrustBadge.vue'
import { getTrust } from '@/data/trust'

defineOptions({
  name: 'BigScreenListPage',
})

interface BigScreenFilters extends ListFilterState {
  search: string
  category: string
}

const router = useRouter()

// 大屏只有 22 个，可信筛选直接在客户端做；图表库有分页，才需要进 API。
const verifiedOnly = ref(
  new URLSearchParams(window.location.search).get('verified') === '1'
)
const availableVerified = computed(
  () => bigscreenList.filter((item) => getTrust('bigscreen', item.id)).length
)
watch(verifiedOnly, (on) => {
  const params = new URLSearchParams(window.location.search)
  if (on) params.set('verified', '1')
  else params.delete('verified')
  const qs = params.toString()
  window.history.replaceState(
    null,
    '',
    `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`
  )
})

const { filters, debouncedFilters } = useListFilter<BigScreenFilters>({
  initial: {
    search: '',
    category: '',
  },
  debounce: 300,
  // 筛选状态同步到 URL query（?q=&cat=），刷新/分享可恢复
  syncUrl: true,
  urlKeys: { search: 'q', category: 'cat' },
})

const {
  data,
  error: fetchError,
  refresh: refreshItems,
} = useResourceFetch<BigScreenConfig[]>(async () => bigscreenList, {
  initial: bigscreenList,
})

// ─── 侧边栏分类（按数量降序排列） ───
const sidebarItems = computed<TreeNode[]>(() => {
  const list = data.value
  if (!list) return []
  const counts = new Map<string, number>()
  list.forEach((item) => {
    counts.set(item.category, (counts.get(item.category) ?? 0) + 1)
  })
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => ({
      id: name,
      label: name,
      icon: 'desktop-windows',
      count,
    }))
})

const sidebarAllCount = computed(() => data.value?.length ?? 0)

const activeSidebarId = computed(() => filters.category || 'all')

function handleSidebarSelect(id: string) {
  filters.category = id === 'all' ? '' : id
}

// ─── 筛选后的列表 ───
const filteredItems = computed<BigScreenConfig[]>(() => {
  const list = data.value
  if (!list) return []
  const query = debouncedFilters.value.search.trim().toLowerCase()
  return list.filter((item) => {
    if (verifiedOnly.value && !getTrust('bigscreen', item.id)) return false
    const matchCategory = !filters.category || item.category === filters.category
    const matchSearch =
      !query ||
      item.title.toLowerCase().includes(query) ||
      item.description.toLowerCase().includes(query) ||
      item.category.toLowerCase().includes(query)
    return matchCategory && matchSearch
  })
})

const errorMessage = computed(() => fetchError.value?.message ?? '加载大屏列表失败')

function goToBigScreen(id: string) {
  router.push({ name: 'BigScreenDetail', params: { id } })
}

// ─── 缩略图加载失败时 fallback 到图标 ───
const failedThumbnails = ref(new Set<string>())

function onThumbnailError(id: string) {
  failedThumbnails.value.add(id)
}

function hasThumbnail(item: BigScreenConfig): boolean {
  return !!item.thumbnail && !failedThumbnails.value.has(item.id)
}

// ─── 卡片键盘交互 ───
function onCardKeydown(e: KeyboardEvent, id: string) {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault()
    goToBigScreen(id)
  }
}
</script>

<template>
  <div class="bigscreen-shell">
    <aside class="bigscreen-sidebar">
      <TreeSidebar
        :items="sidebarItems"
        :active-id="activeSidebarId"
        mode="flat"
        :show-all="true"
        all-id="all"
        all-label="全部大屏"
        all-icon="ms:apps"
        :all-count="sidebarAllCount"
        title="大屏分类"
        title-icon="ms:apps"
        @select="handleSidebarSelect"
      />
    </aside>

    <main class="bigscreen-main">
      <!-- 移动端分类横滑条：240px 侧栏 + 300px 卡片网格在 390px 必然溢出 -->
      <div class="bigscreen-mobile-cats" role="tablist" aria-label="大屏分类">
        <button
          type="button"
          class="bigscreen-mobile-cats__item"
          :class="{ 'bigscreen-mobile-cats__item--active': !filters.category }"
          @click="filters.category = ''"
        >
          全部
          <span>{{ sidebarAllCount }}</span>
        </button>
        <button
          v-for="cat in sidebarItems"
          :key="cat.id"
          type="button"
          class="bigscreen-mobile-cats__item"
          :class="{ 'bigscreen-mobile-cats__item--active': filters.category === cat.id }"
          @click="filters.category = String(cat.id)"
        >
          {{ cat.label }}
          <span>{{ cat.count }}</span>
        </button>
      </div>

      <div class="bigscreen-page">
        <!-- 大头部仅"全部"展示；选中分类时由子标题条承接（避免每级菜单重复大头部） -->
        <PageHeader
          v-if="!filters.category"
          title="全部大屏"
          :description="`共 ${filteredItems.length} 个大屏可视化模板`"
        >
          <template #actions>
            <SearchFilterBar
              v-model:search="filters.search"
              placeholder="搜索大屏名称或描述..."
              class="bigscreen-page__search"
            />
          </template>
        </PageHeader>

        <!-- 分类子标题条（承接搜索） -->
        <div v-else class="bigscreen-sub-header">
          <div class="bigscreen-sub-header__icon">
            <AppIcon icon="ms:desktop_windows" :size="22" />
          </div>
          <h2 class="bigscreen-sub-header__title">{{ filters.category }}</h2>
          <span class="bigscreen-sub-header__count">{{ filteredItems.length }} 个大屏</span>
          <div class="bigscreen-sub-header__search">
            <SearchFilterBar
              v-model:search="filters.search"
              placeholder="搜索大屏名称或描述..."
              class="bigscreen-sub-header__search-inner"
            />
          </div>
        </div>

        <!-- Error -->
        <EmptyState
          v-if="fetchError"
          type="error"
          :title="`加载失败：${errorMessage}`"
          show-retry
          @retry="refreshItems"
        />

        <!-- Empty -->
        <EmptyState
          v-else-if="filteredItems.length === 0"
          type="empty"
          title="未找到匹配的大屏模板"
        />

        <template v-else>
        <!-- 可信筛选：与图表库同一口径，只保留进入审计且自动冒烟通过的大屏 -->
        <div v-if="availableVerified > 0" class="bigscreen-trust-filter">
          <button
            type="button"
            class="bigscreen-trust-filter__toggle"
            :class="{ 'is-active': verifiedOnly }"
            :aria-pressed="verifiedOnly"
            @click="verifiedOnly = !verifiedOnly"
          >
            <AppIcon :icon="verifiedOnly ? 'ms:check_circle' : 'ms:science'" :size="14" />
            只看已验证
            <span>{{ availableVerified }}</span>
          </button>
          <span class="bigscreen-trust-filter__hint">自动冒烟通过，不代表设计评审</span>
        </div>

        <!-- Grid -->
        <div class="bigscreen-grid">
          <!-- 卡片标题是 H3，补一个不可见 H2 承接层级 -->
          <h2 class="sr-only">大屏模板列表</h2>
          <article
            v-for="item in filteredItems"
            :key="item.id"
            class="bigscreen-card"
            tabindex="0"
            role="link"
            :aria-label="item.title"
            @click="goToBigScreen(item.id)"
            @keydown="onCardKeydown($event, item.id)"
          >
            <div class="bigscreen-card__preview">
              <img
                v-if="hasThumbnail(item)"
                :src="item.thumbnail"
                :alt="item.title"
                class="bigscreen-card__cover-img"
                loading="lazy"
                @error="onThumbnailError(item.id)"
              />
              <AppIcon
                v-else
                icon="ms:desktop_windows"
                :size="56"
                class="bigscreen-card__cover-icon"
              />
              <TrustBadge
                class="bigscreen-card__trust"
                :record="getTrust('bigscreen', item.id)"
                overlay
              />
            </div>
            <div class="bigscreen-card__body">
              <!-- 分类从缩略图上的胶囊角标移到正文：不再遮挡大屏最有信息量的右下角 -->
              <span class="bigscreen-card__category">{{ item.category }}</span>
              <h3 class="bigscreen-card__title card-title-lg">{{ item.title }}</h3>
              <p class="bigscreen-card__desc">{{ item.description }}</p>
            </div>
          </article>
        </div>
        </template>
      </div>
    </main>
  </div>
</template>

<style scoped>
.bigscreen-shell {
  display: flex;
  min-height: calc(100vh - var(--header-height));
  background: rgb(var(--color-background-rgb));
  color: rgb(var(--color-text-rgb));
}

.bigscreen-sidebar {
  width: 240px;
  flex-shrink: 0;
  padding: 20px 0 24px;
  border-right: 1px solid rgb(var(--color-border-glass-rgb) / var(--color-border-glass-alpha, 1));
  background: rgb(var(--color-surface-rgb) / 0.6);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  overflow-y: auto;
  position: sticky;
  top: var(--header-height);
  height: calc(100vh - var(--header-height));
  display: flex;
  flex-direction: column;
}

.bigscreen-sidebar :deep(.tree-sidebar) {
  display: flex !important;
}

.bigscreen-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.bigscreen-page {
  flex: 1;
  padding: 28px 32px 48px;
  background:
    radial-gradient(circle at top right, rgb(var(--color-primary-rgb) / 0.04) 0%, transparent 40%),
    linear-gradient(180deg, transparent 0%, rgb(var(--color-surface-dim-rgb) / 0.3) 100%);
}

.bigscreen-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 20px;
}

/* 分类子标题条：大头部仅"全部"展示，分类下承接标题与搜索 */
.bigscreen-sub-header {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 28px;
  padding-bottom: 18px;
  border-bottom: 1px solid rgb(var(--color-border-glass-rgb) / 0.12);
}

.bigscreen-sub-header__icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: var(--radius-lg);
  color: rgb(var(--color-primary-rgb));
  background: rgb(var(--color-primary-rgb) / 0.12);
}

.bigscreen-sub-header__title {
  margin: 0;
  font-family: var(--font-heading);
  font-size: 1.4rem;
  font-weight: 700;
  color: rgb(var(--color-text-rgb));
}

.bigscreen-sub-header__count {
  font-size: 0.85rem;
  color: rgb(var(--color-text-secondary-rgb));
}

.bigscreen-sub-header__search {
  margin-left: auto;
}

.bigscreen-sub-header__search-inner {
  width: 260px;
  margin-bottom: 0;
  padding: 0;
  background: transparent;
  box-shadow: none;
}

/* 合并进页头右侧的搜索框：剥离 SearchFilterBar 的独立卡片外壳 */
.bigscreen-page__search {
  width: 260px;
  margin-bottom: 0;
  padding: 0;
  background: transparent;
  box-shadow: none;
}

.bigscreen-card {
  display: flex;
  flex-direction: column;
  border-radius: var(--radius-md);
  background: rgb(var(--color-surface-rgb) / 0.85);
  border: 1px solid rgb(var(--color-border-glass-rgb) / var(--color-border-glass-alpha, 1));
  overflow: hidden;
  cursor: pointer;
  transition:
    transform var(--duration-smooth) var(--ease-spring),
    box-shadow var(--duration-smooth) var(--ease-out),
    border-color var(--duration-base) var(--ease-out);
}

.bigscreen-card:hover,
.bigscreen-card:focus-visible {
  transform: translateY(-2px);
  box-shadow: var(--shadow-card-hover);
  border-color: rgb(var(--color-primary-rgb) / 0.25);
}

.bigscreen-card:focus-visible {
  outline: 2px solid rgb(var(--color-primary-rgb) / 0.6);
  outline-offset: 2px;
}

.bigscreen-trust-filter {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 12px;
  margin: 0 0 16px;
}

.bigscreen-trust-filter__toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 9px;
  border: 1px solid rgb(var(--color-text-rgb) / 0.14);
  border-radius: 999px;
  background: transparent;
  color: rgb(var(--color-text-secondary-rgb));
  font-size: 0.7rem;
  cursor: pointer;
  transition:
    color 0.15s ease,
    border-color 0.15s ease,
    background-color 0.15s ease;
}

.bigscreen-trust-filter__toggle:hover {
  color: rgb(var(--color-text-rgb));
  border-color: rgb(var(--color-text-rgb) / 0.24);
}

.bigscreen-trust-filter__toggle.is-active {
  color: rgb(var(--color-success-rgb));
  border-color: rgb(var(--color-success-rgb) / 0.4);
  background: rgb(var(--color-success-rgb) / 0.1);
}

.bigscreen-trust-filter__toggle span {
  font-family: var(--font-mono);
  font-size: 0.62rem;
  opacity: 0.75;
}

.bigscreen-trust-filter__hint {
  font-size: 0.64rem;
  color: rgb(var(--color-text-secondary-rgb) / 0.66);
}

.bigscreen-card__trust {
  position: absolute;
  top: 10px;
  right: 10px;
  /* 卡片是整块点击区：徽章只读，不抢 click / Enter */
  pointer-events: none;
}

.bigscreen-card__preview {
  position: relative;
  height: 160px;
  display: flex;
  align-items: center;
  justify-content: center;
  background:
    radial-gradient(circle at top right, rgb(var(--color-primary-rgb) / 0.14), transparent 40%),
    linear-gradient(
      135deg,
      rgb(var(--color-surface-bright-rgb) / 0.6) 0%,
      rgb(var(--color-surface-rgb) / 0.9) 100%
    );
  border-bottom: 1px solid rgb(var(--color-border-glass-rgb) / var(--color-border-glass-alpha, 1));
  overflow: hidden;
}

.bigscreen-card__cover-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.bigscreen-card__cover-icon {
  color: rgb(var(--color-primary-rgb));
  opacity: 0.6;
}

.bigscreen-card__category {
  font-family: var(--font-mono);
  font-size: 0.62rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgb(var(--color-primary-rgb));
}

.bigscreen-card__body {
  padding: 16px 20px 20px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  flex: 1;
}

.bigscreen-card__title {
  margin: 0;
  line-height: 1.3;
}

.bigscreen-card__desc {
  margin: 0;
  font-size: 0.8125rem;
  line-height: 1.55;
  color: rgb(var(--color-text-secondary-rgb) / 0.75);
}

/* ─── 移动端 ─────────────────────────────────────────────────────────────── */
.bigscreen-mobile-cats {
  display: none;
}

@media (max-width: 900px) {
  .bigscreen-sidebar {
    display: none;
  }

  .bigscreen-mobile-cats {
    position: sticky;
    top: var(--header-height);
    z-index: 20;
    display: flex;
    gap: 8px;
    padding: 10px 16px;
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scrollbar-width: none;
    border-bottom: 1px solid rgb(var(--color-border-glass-rgb) / 0.14);
    background: rgb(var(--color-surface-rgb) / 0.92);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
  }

  .bigscreen-mobile-cats::-webkit-scrollbar {
    display: none;
  }

  .bigscreen-mobile-cats__item {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    flex-shrink: 0;
    padding: 7px 12px;
    border: 1px solid rgb(var(--color-border-glass-rgb) / 0.25);
    border-radius: 999px;
    background: transparent;
    color: rgb(var(--color-text-secondary-rgb));
    font-family: inherit;
    font-size: 0.8rem;
    cursor: pointer;
  }

  .bigscreen-mobile-cats__item span {
    font-family: var(--font-mono);
    font-size: 0.7rem;
    opacity: 0.7;
  }

  .bigscreen-mobile-cats__item--active {
    color: rgb(var(--color-primary-rgb));
    border-color: rgb(var(--color-primary-rgb) / 0.35);
    background: rgb(var(--color-primary-rgb) / 0.1);
  }

  .bigscreen-page {
    padding: 20px 16px 40px;
  }

  .bigscreen-grid {
    grid-template-columns: 1fr;
    gap: 16px;
  }

  .bigscreen-sub-header {
    flex-wrap: wrap;
    gap: 10px;
  }

  .bigscreen-sub-header__search {
    width: 100%;
  }
}

@media (max-width: 480px) {
  .bigscreen-card__body {
    padding: 14px 16px 16px;
  }
}
</style>
