<script setup lang="ts">
/**
 * GlobalSearch — 跨 5 个图表库 + 22 个大屏的全局搜索（⌘K / Ctrl+K）。
 *
 * 性能边界：5 个库的完整元数据（gzip 约 74KB）只在首次打开时加载，不进首页入口；
 * 搜索结果每组最多渲染 6 条、总计最多 30 条，避免一次性挂 1300+ DOM 节点。
 * 分组标题提供“查看全部”，把关键词带到对应库列表继续筛选，不会丢结果。
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/common/AppIcon.vue'
import { loadSearchItems, searchItems, type SearchHit, type SearchItem } from '@/api/search'
import { CHART_LIBRARIES } from '@/config/chartLibraries'
import { useFocusTrap, useScrollLock } from '@/composables/useOverlay'
import { track } from '@/composables/useTelemetry'

const LIBRARY_NAMES = new Map<string, string>([
  ...CHART_LIBRARIES.map((lib) => [lib.id, lib.name] as const),
  ['bigscreen', '大屏模板'],
])
const BIGSCREEN_LIBRARY = 'bigscreen'
// 这三个库的详情页有独立命名路由（带 meta.hideHeader），必须按库跳转
const IMMERSIVE_ROUTES: Record<string, string> = {
  three: 'ChartExampleDetailThree',
  webgl: 'ChartExampleDetailWebGL',
  cesium: 'ChartExampleDetailCesium',
}
const VISIBLE_LIMIT = 30
const GROUP_LIMIT = 6

const router = useRouter()
const route = useRoute()
const open = ref(false)
const query = ref('')
const activeIndex = ref(0)
const items = ref<SearchItem[]>([])
const loading = ref(false)
const loadError = ref(false)
const inputRef = ref<HTMLInputElement | null>(null)
const panelRef = ref<HTMLElement | null>(null)
const listRef = ref<HTMLElement | null>(null)
let loaded = false
let searchStartedAt = 0
let searchTimer: ReturnType<typeof setTimeout> | null = null
let lastTrackedSearch = ''

async function ensureLoaded() {
  if (loaded || loading.value) return
  loading.value = true
  loadError.value = false
  try {
    items.value = await loadSearchItems()
    loaded = true
  } catch {
    loadError.value = true
  } finally {
    loading.value = false
  }
}

const matched = computed(() => searchItems(items.value, query.value))
const matchTotal = computed(() => matched.value.total)
const intentText = computed(() => matched.value.intent.ruleLabels.join(' · '))

/**
 * 先按意图分组，再给每条结果分配全局 activeIndex：
 * 键盘上下键走的是扁平顺序，视觉上按库分段，两者不能各排各的。
 */
const groupedResults = computed(() => {
  // 分组总数取“全部命中”，列表每组只放 6 条；否则 29 条折线图会把
  // 其他库整段挤出面板，用户也失去“去库里看全部”的入口。
  const totals = new Map(
    matched.value.groups.map((group) => [group.key, group.hits.length])
  )
  const groups = new Map<
    string,
    {
      key: string
      label: string
      total: number
      entries: Array<{ hit: SearchHit; index: number }>
    }
  >()
  const perGroup = new Map<string, number>()
  let index = 0
  for (const hit of matched.value.hits) {
    if (index >= VISIBLE_LIMIT) break
    const key = hit.item.type === 'bigscreen' ? BIGSCREEN_LIBRARY : hit.item.library
    const used = perGroup.get(key) ?? 0
    if (used >= GROUP_LIMIT) continue
    perGroup.set(key, used + 1)
    let group = groups.get(key)
    if (!group) {
      const label = matched.value.groups.find((item) => item.key === key)?.label ?? key
      group = { key, label, total: totals.get(key) ?? 0, entries: [] }
      groups.set(key, group)
    }
    group.entries.push({ hit, index })
    index += 1
  }
  return [...groups.values()]
})

const results = computed(() =>
  groupedResults.value.flatMap((group) => group.entries.map((entry) => entry.hit.item))
)
const overflow = computed(() => matchTotal.value > results.value.length)
const total = computed(() => items.value.length)

useScrollLock(open)
useFocusTrap(panelRef, open, inputRef)

function show() {
  open.value = true
  query.value = ''
  activeIndex.value = 0
  searchStartedAt = performance.now()
  lastTrackedSearch = ''
  void ensureLoaded()
  void nextTick(() => inputRef.value?.focus())
}

/** 搜索事件按“查询 + 结果数”去重，避免每个按键都写一条。 */
function emitSearchTelemetry() {
  const keyword = query.value.trim()
  if (!open.value || keyword.length < 2) return
  const key = `${keyword}|${matchTotal.value}`
  if (key === lastTrackedSearch) return
  lastTrackedSearch = key
  track('search', {
    query: keyword,
    queryLength: keyword.length,
    results: matchTotal.value,
    ms: Math.max(0, Math.round(performance.now() - searchStartedAt)),
  })
}

function scheduleSearchTelemetry() {
  if (searchTimer) clearTimeout(searchTimer)
  if (!open.value) return
  searchTimer = setTimeout(emitSearchTelemetry, 450)
}

function close() {
  if (searchTimer) {
    clearTimeout(searchTimer)
    searchTimer = null
  }
  emitSearchTelemetry()
  open.value = false
}

function scrollActiveIntoView(): void {
  void nextTick(() => {
    const active = listRef.value?.querySelector<HTMLElement>('.gsearch__item--active')
    active?.scrollIntoView({ block: 'nearest' })
  })
}

function moveActive(delta: number): void {
  if (!results.value.length) return
  activeIndex.value =
    (activeIndex.value + delta + results.value.length) % results.value.length
  scrollActiveIntoView()
}

function go(item: SearchItem) {
  emitSearchTelemetry()
  track('search_click', {
    query: query.value.trim(),
    id: item.id,
    library: item.type === 'bigscreen' ? 'bigscreen' : item.library,
    type: item.type,
  })
  close()
  if (item.type === 'bigscreen') {
    void router.push({ name: 'BigScreenDetail', params: { id: item.id } })
    return
  }
  const routeName = IMMERSIVE_ROUTES[item.library]
  if (routeName) {
    void router.push({ name: routeName, params: { id: item.id } })
  } else {
    void router.push({
      name: 'ChartExampleDetail',
      params: { library: item.library, id: item.id },
    })
  }
}

/** 超量结果入口：把当前关键词带到对应库列表，分页查看全部命中 */
function openInLibrary(library: string) {
  const keyword = query.value.trim()
  emitSearchTelemetry()
  track('search_more', { query: keyword, library, from: 'search' })
  close()
  if (library === BIGSCREEN_LIBRARY) {
    void router.push({ name: 'BigScreenList', query: keyword ? { q: keyword } : {} })
    return
  }
  void router.push({
    name: 'ChartLibrary',
    params: { library },
    query: keyword ? { q: keyword } : {},
  })
}

/**
 * 结果行只展示“额外信息”：库名和分类已经在 meta 里，再写“分类：折线图”
 * 只是重复；保留标签、地图、3D 等能解释排序的线索。
 */
function visibleReason(hit: SearchHit): string | null {
  return (
    hit.reasons.find(
      (reason) =>
        !reason.startsWith('分类：') &&
        !reason.startsWith('指定库：') &&
        reason !== '大屏场景' &&
        reason !== '图表示例' &&
        reason !== '标题包含查询词' &&
        reason !== '标题完全匹配' &&
        !(
          reason.startsWith('标签：') &&
          (hit.item.title.includes(reason.slice(3)) ||
            hit.item.category.includes(reason.slice(3)))
        )
    ) ?? null
  )
}

function onDialogKeydown(event: KeyboardEvent) {
  const target = event.target as HTMLElement | null
  const isActionControl = !!target?.closest('.gsearch__group-more, .gsearch__esc')
  if (event.key === 'Escape') {
    event.preventDefault()
    close()
    return
  }
  // 库筛选/关闭按钮的 Enter 交给浏览器原生 click，别被结果列表抢走
  if (isActionControl) return
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    moveActive(1)
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    moveActive(-1)
  } else if (event.key === 'Enter') {
    // 焦点在结果按钮上时浏览器还会触发原生 click；阻止默认避免二次跳转
    const item = results.value[activeIndex.value]
    if (item) {
      event.preventDefault()
      go(item)
    }
  }
}

function onGlobalKeydown(event: KeyboardEvent) {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    open.value ? close() : show()
  }
}

// 查询变化时回到第一条，避免“高亮还停在旧结果第 8 条”
watch(query, () => {
  activeIndex.value = 0
  searchStartedAt = performance.now()
  scheduleSearchTelemetry()
})

// 索引/结果变化时补一次（查询很快时结果可能晚于 debounce 到达）
watch(matchTotal, scheduleSearchTelemetry)

// 结果变少（如从“图”切到“地图”）时把高亮拉回有效范围，避免 Enter 打开不存在的项。
watch(results, (list) => {
  if (!list.length) {
    activeIndex.value = 0
    return
  }
  if (activeIndex.value >= list.length) activeIndex.value = list.length - 1
})

// 点结果或库入口会主动 close；浏览器返回/路由被外部改写时也要收起，
// 否则搜索面板会覆盖新页面，body 滚动锁也没有释放路径。
watch(
  () => route.fullPath,
  () => {
    if (open.value) close()
  }
)

onMounted(() => document.addEventListener('keydown', onGlobalKeydown))
onBeforeUnmount(() => document.removeEventListener('keydown', onGlobalKeydown))
</script>

<template>
  <button
    type="button"
    class="global-search-trigger"
    title="搜索全部示例与大屏（⌘K / Ctrl+K）"
    aria-label="搜索全部示例与大屏"
    @click="show"
  >
    <AppIcon icon="ms:search" :size="17" />
    <span class="global-search-trigger__label">搜索示例</span>
    <kbd class="global-search-trigger__kbd">⌘K</kbd>
  </button>

  <Teleport to="body">
    <Transition name="gsearch">
      <div v-if="open" class="gsearch" role="dialog" aria-modal="true" aria-label="搜索示例与大屏">
        <div class="gsearch__backdrop" @click="close" />
        <div
          ref="panelRef"
          class="gsearch__panel"
          tabindex="-1"
          @keydown="onDialogKeydown"
        >
          <div class="gsearch__input-row">
            <AppIcon icon="ms:search" :size="20" class="gsearch__search-icon" />
            <input
              ref="inputRef"
              v-model="query"
              type="text"
              class="gsearch__input"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded="true"
              aria-controls="gsearch-listbox"
              :aria-activedescendant="
                results.length ? `gsearch-option-${activeIndex}` : undefined
              "
              :placeholder="
                total
                  ? `搜索 ${total} 个示例 / 大屏：标题、分类、场景…`
                  : '正在载入搜索索引…'
              "
              autocomplete="off"
              spellcheck="false"
            />
            <button type="button" class="gsearch__esc" @click="close">Esc</button>
          </div>

          <div class="gsearch__body">
            <p v-if="loading" class="gsearch__hint">正在载入搜索索引…</p>
            <p v-else-if="loadError" class="gsearch__hint">
              搜索索引加载失败，请关闭后重试。
            </p>
            <p v-else-if="!query.trim()" class="gsearch__hint">
              已收录 {{ total }} 个示例与大屏，输入关键词开始搜索。
            </p>
            <p v-else-if="!results.length" class="gsearch__hint">
              没有匹配“{{ query.trim() }}”的示例或大屏。
            </p>
            <template v-else>
              <div class="gsearch__summary" aria-live="polite">
                <span>
                  共 <strong>{{ matchTotal }}</strong> 条
                  <template v-if="overflow">，显示前 {{ results.length }} 条</template>
                </span>
              </div>
              <div v-if="intentText" class="gsearch__intent">
                意图：{{ intentText }}
              </div>
              <div
                id="gsearch-listbox"
                ref="listRef"
                class="gsearch__groups"
                role="listbox"
                aria-label="搜索结果"
              >
                <div
                  v-for="group in groupedResults"
                  :key="group.key"
                  class="gsearch__group"
                  role="group"
                  :aria-label="group.label"
                >
                  <div class="gsearch__group-label" role="presentation">
                    <span class="gsearch__group-name">
                      {{ group.label }} <span>{{ group.total }}</span>
                    </span>
                    <button
                      v-if="group.total > group.entries.length"
                      type="button"
                      class="gsearch__group-more"
                      @click="openInLibrary(group.key)"
                    >
                      查看全部
                    </button>
                  </div>
                  <ul class="gsearch__list">
                    <li
                      v-for="entry in group.entries"
                      :key="`${entry.hit.item.library}-${entry.hit.item.id}`"
                    >
                      <button
                        type="button"
                        :id="`gsearch-option-${entry.index}`"
                        class="gsearch__item"
                        :class="{ 'gsearch__item--active': entry.index === activeIndex }"
                        role="option"
                        :aria-selected="entry.index === activeIndex"
                        @mouseenter="activeIndex = entry.index"
                        @focus="activeIndex = entry.index"
                        @click="go(entry.hit.item)"
                      >
                        <span class="gsearch__item-icon">
                          <AppIcon
                            :icon="
                              entry.hit.item.type === 'bigscreen'
                                ? 'ms:desktop_windows'
                                : 'ms:insert_chart'
                            "
                            :size="16"
                          />
                        </span>
                        <span class="gsearch__item-text">
                          <span class="gsearch__item-title">{{ entry.hit.item.title }}</span>
                          <span class="gsearch__item-meta">
                            {{
                              entry.hit.item.type === 'bigscreen'
                                ? '大屏模板'
                                : (LIBRARY_NAMES.get(entry.hit.item.library) ??
                                  entry.hit.item.library)
                            }}
                            · {{ entry.hit.item.category }}
                            <template v-if="visibleReason(entry.hit)">
                              · {{ visibleReason(entry.hit) }}
                            </template>
                          </span>
                        </span>
                        <AppIcon
                          icon="ms:chevron_right"
                          :size="16"
                          class="gsearch__item-arrow"
                        />
                      </button>
                    </li>
                  </ul>
                </div>
              </div>
            </template>
          </div>

          <footer class="gsearch__foot">
            <span><kbd>↑</kbd><kbd>↓</kbd> 选择</span>
            <span><kbd>↵</kbd> 打开</span>
            <span><kbd>Esc</kbd> 关闭</span>
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.global-search-trigger {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  height: 34px;
  padding: 0 8px 0 10px;
  border: 1px solid rgb(var(--color-border-glass-rgb) / 0.22);
  border-radius: 9px;
  background: rgb(var(--color-surface-container-rgb) / 0.55);
  color: rgb(var(--color-text-secondary-rgb));
  font-family: inherit;
  font-size: 0.8rem;
  cursor: pointer;
  transition:
    border-color 0.2s ease,
    color 0.2s ease,
    background 0.2s ease;
}

.global-search-trigger:hover {
  color: rgb(var(--color-text-rgb));
  border-color: rgb(var(--color-primary-rgb) / 0.35);
  background: rgb(var(--color-surface-container-high-rgb) / 0.7);
}

.global-search-trigger__kbd {
  padding: 2px 5px;
  border-radius: 5px;
  background: rgb(var(--color-border-glass-rgb) / 0.1);
  font-family: var(--font-mono);
  font-size: 0.68rem;
  color: rgb(var(--color-text-secondary-rgb) / 0.7);
}

.gsearch {
  position: fixed;
  inset: 0;
  z-index: 200;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 12vh 16px 16px;
}

.gsearch__backdrop {
  position: absolute;
  inset: 0;
  background: rgb(0 0 0 / 0.45);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
}

.gsearch__panel {
  position: relative;
  display: flex;
  flex-direction: column;
  width: min(660px, 100%);
  max-height: min(70vh, 620px);
  border: 1px solid rgb(var(--color-border-glass-rgb) / 0.3);
  border-radius: 16px;
  background: rgb(var(--color-surface-rgb) / 0.98);
  box-shadow: 0 32px 80px rgb(var(--color-shadow-rgb) / 0.32);
  overflow: hidden;
}

.gsearch__input-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 16px;
  border-bottom: 1px solid rgb(var(--color-border-glass-rgb) / 0.16);
}

.gsearch__search-icon {
  color: rgb(var(--color-text-secondary-rgb) / 0.7);
}

.gsearch__input {
  flex: 1;
  min-width: 0;
  border: none;
  outline: none;
  background: transparent;
  color: rgb(var(--color-text-rgb));
  font-family: inherit;
  font-size: 0.95rem;
}

.gsearch__input::placeholder {
  /* 同 AppInput：占位符也要满足正文对比度 */
  color: rgb(var(--color-text-secondary-rgb) / 0.9);
}

.gsearch__esc {
  padding: 3px 6px;
  border: 1px solid rgb(var(--color-border-glass-rgb) / 0.25);
  border-radius: 5px;
  background: transparent;
  color: rgb(var(--color-text-secondary-rgb) / 0.7);
  font-family: var(--font-mono);
  font-size: 0.65rem;
  cursor: pointer;
}

.gsearch__body {
  flex: 1;
  min-height: 88px;
  overflow-y: auto;
  padding: 6px;
}

.gsearch__hint {
  margin: 0;
  padding: 22px 14px;
  font-size: 0.82rem;
  color: rgb(var(--color-text-secondary-rgb) / 0.7);
  text-align: center;
}

.gsearch__summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 10px 4px;
  font-size: 0.75rem;
  color: rgb(var(--color-text-secondary-rgb) / 0.8);
}

.gsearch__summary strong {
  color: rgb(var(--color-text-rgb));
  font-weight: 600;
}

.gsearch__summary-more {
  color: rgb(var(--color-primary-rgb));
}

.gsearch__intent {
  padding: 0 10px 6px;
  font-size: 0.7rem;
  color: rgb(var(--color-primary-rgb) / 0.92);
}

.gsearch__groups {
  padding-bottom: 4px;
}

.gsearch__group + .gsearch__group {
  margin-top: 4px;
}

.gsearch__group-label {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 10px 2px;
  font-family: var(--font-mono);
  font-size: 0.62rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgb(var(--color-text-secondary-rgb) / 0.65);
}

.gsearch__group-name {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-family: var(--font-mono);
}

.gsearch__group-name span {
  color: rgb(var(--color-primary-rgb));
  font-family: var(--font-mono);
}

.gsearch__group-more {
  margin-left: auto;
  padding: 2px 4px;
  border: none;
  background: none;
  color: rgb(var(--color-primary-rgb) / 0.9);
  font-family: inherit;
  font-size: 0.62rem;
  cursor: pointer;
}

.gsearch__group-more:hover {
  text-decoration: underline;
}

.gsearch__list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.gsearch__item {
  display: flex;
  align-items: center;
  gap: 11px;
  width: 100%;
  padding: 9px 10px;
  border: none;
  border-radius: 10px;
  background: transparent;
  color: inherit;
  font-family: inherit;
  text-align: left;
  cursor: pointer;
}

.gsearch__item--active {
  background: rgb(var(--color-primary-rgb) / 0.1);
}

.gsearch__item-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  flex-shrink: 0;
  border-radius: 8px;
  background: rgb(var(--color-primary-rgb) / 0.1);
  color: rgb(var(--color-primary-rgb));
}

.gsearch__item-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  flex: 1;
}

.gsearch__item-title {
  font-size: 0.86rem;
  color: rgb(var(--color-text-rgb));
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.gsearch__item-meta {
  font-size: 0.7rem;
  color: rgb(var(--color-text-secondary-rgb) / 0.65);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.gsearch__item-arrow {
  color: rgb(var(--color-text-secondary-rgb) / 0.4);
}

.gsearch__foot {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 9px 16px;
  border-top: 1px solid rgb(var(--color-border-glass-rgb) / 0.14);
  font-size: 0.68rem;
  color: rgb(var(--color-text-secondary-rgb) / 0.6);
}

.gsearch__foot kbd {
  padding: 1px 4px;
  margin-right: 2px;
  border: 1px solid rgb(var(--color-border-glass-rgb) / 0.25);
  border-radius: 4px;
  font-family: var(--font-mono);
}

@media (max-width: 900px) {
  .global-search-trigger {
    width: 36px;
    height: 36px;
    justify-content: center;
    padding: 0;
  }

  .global-search-trigger__label,
  .global-search-trigger__kbd {
    display: none;
  }

  .gsearch {
    padding-top: 8vh;
  }
}

.gsearch-enter-active,
.gsearch-leave-active {
  transition: opacity 0.18s ease;
}

.gsearch-enter-active .gsearch__panel,
.gsearch-leave-active .gsearch__panel {
  transition: transform 0.24s cubic-bezier(0.22, 1, 0.36, 1);
}

.gsearch-enter-from,
.gsearch-leave-to {
  opacity: 0;
}

.gsearch-enter-from .gsearch__panel,
.gsearch-leave-to .gsearch__panel {
  transform: translateY(-8px) scale(0.985);
}

@media (prefers-reduced-motion: reduce) {
  .gsearch-enter-active,
  .gsearch-leave-active,
  .gsearch-enter-active .gsearch__panel,
  .gsearch-leave-active .gsearch__panel {
    transition: none;
  }
}
</style>
