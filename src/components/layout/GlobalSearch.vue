<script setup lang="ts">
/**
 * GlobalSearch — 跨 5 个图表库的全局搜索（⌘K / Ctrl+K）。
 *
 * 性能边界：manifest（约 415KB）只在首次打开时动态 import，不进首页入口；
 * 搜索结果最多渲染 30 条，避免一次性挂 1900 个 DOM 节点。
 */
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import AppIcon from '@/components/common/AppIcon.vue'
import { CHART_LIBRARIES } from '@/config/chartLibraries'

interface SearchItem {
  id: string
  title: string
  category: string
  tags: string[]
  library: string
}

const LIBRARY_NAMES = new Map(CHART_LIBRARIES.map((lib) => [lib.id, lib.name]))
// 这三个库的详情页有独立命名路由（带 meta.hideHeader），必须按库跳转
const IMMERSIVE_ROUTES: Record<string, string> = {
  three: 'ChartExampleDetailThree',
  webgl: 'ChartExampleDetailWebGL',
  cesium: 'ChartExampleDetailCesium',
}

const router = useRouter()
const open = ref(false)
const query = ref('')
const activeIndex = ref(0)
const items = ref<SearchItem[]>([])
const loading = ref(false)
const inputRef = ref<HTMLInputElement | null>(null)
let loaded = false

async function ensureLoaded() {
  if (loaded || loading.value) return
  loading.value = true
  try {
    const { LOCAL_LIBRARY_MANIFESTS } = await import('@/chart-examples/manifest')
    items.value = Object.entries(LOCAL_LIBRARY_MANIFESTS).flatMap(([library, entry]) =>
      entry.manifest.map((item) => ({
        id: item.id,
        title: item.title,
        category: item.category,
        tags: item.tags,
        library,
      }))
    )
    loaded = true
  } finally {
    loading.value = false
  }
}

const results = computed(() => {
  const keyword = query.value.trim().toLowerCase()
  if (!keyword) return []
  return items.value
    .map((item) => {
      const title = item.title.toLowerCase()
      const category = item.category.toLowerCase()
      const tags = item.tags.join(' ').toLowerCase()
      const meta = `${item.id} ${LIBRARY_NAMES.get(item.library) ?? ''}`.toLowerCase()
      // 标题命中优先于分类/标签：搜“地图”时“全国主要城市空气质量 - 百度地图”应排在
      // 仅靠 tag 命中的条目之前，否则 30 条截断会把真正相关的挤出视野。
      let score = 0
      if (title.includes(keyword)) score += 4
      if (category.includes(keyword)) score += 2
      if (tags.includes(keyword)) score += 1
      if (meta.includes(keyword)) score += 0.5
      return { item, score }
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 30)
    .map((entry) => entry.item)
})

const total = computed(() => items.value.length)

function show() {
  open.value = true
  query.value = ''
  activeIndex.value = 0
  void ensureLoaded()
  void nextTick(() => inputRef.value?.focus())
}

function close() {
  open.value = false
}

function go(item: SearchItem) {
  close()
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

function onInputKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    close()
    return
  }
  if (!results.value.length) return
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    activeIndex.value = (activeIndex.value + 1) % results.value.length
  } else if (event.key === 'ArrowUp') {
    event.preventDefault()
    activeIndex.value = (activeIndex.value - 1 + results.value.length) % results.value.length
  } else if (event.key === 'Enter') {
    event.preventDefault()
    const item = results.value[activeIndex.value]
    if (item) go(item)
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
})

watch(open, (value) => {
  document.body.style.overflow = value ? 'hidden' : ''
})

onMounted(() => document.addEventListener('keydown', onGlobalKeydown))
onBeforeUnmount(() => {
  document.removeEventListener('keydown', onGlobalKeydown)
  document.body.style.overflow = ''
})
</script>

<template>
  <button
    type="button"
    class="global-search-trigger"
    title="搜索全部示例（⌘K / Ctrl+K）"
    aria-label="搜索全部示例"
    @click="show"
  >
    <AppIcon icon="ms:search" :size="17" />
    <span class="global-search-trigger__label">搜索示例</span>
    <kbd class="global-search-trigger__kbd">⌘K</kbd>
  </button>

  <Teleport to="body">
    <Transition name="gsearch">
      <div v-if="open" class="gsearch" role="dialog" aria-modal="true" aria-label="搜索图表示例">
        <div class="gsearch__backdrop" @click="close" />
        <div class="gsearch__panel">
          <div class="gsearch__input-row">
            <AppIcon icon="ms:search" :size="20" class="gsearch__search-icon" />
            <input
              ref="inputRef"
              v-model="query"
              type="text"
              class="gsearch__input"
              :placeholder="
                total ? `搜索 ${total} 个示例：标题、分类、标签…` : '正在载入示例索引…'
              "
              autocomplete="off"
              spellcheck="false"
              @keydown="onInputKeydown"
            />
            <button type="button" class="gsearch__esc" @click="close">Esc</button>
          </div>

          <div class="gsearch__body">
            <p v-if="loading" class="gsearch__hint">正在载入示例索引…</p>
            <p v-else-if="!query.trim()" class="gsearch__hint">
              已收录 {{ total }} 个示例，输入关键词开始搜索。
            </p>
            <p v-else-if="!results.length" class="gsearch__hint">
              没有匹配“{{ query.trim() }}”的示例。
            </p>
            <ul v-else class="gsearch__list">
              <li v-for="(item, index) in results" :key="`${item.library}-${item.id}`">
                <button
                  type="button"
                  class="gsearch__item"
                  :class="{ 'gsearch__item--active': index === activeIndex }"
                  @mouseenter="activeIndex = index"
                  @click="go(item)"
                >
                  <span class="gsearch__item-icon">
                    <AppIcon icon="ms:insert_chart" :size="16" />
                  </span>
                  <span class="gsearch__item-text">
                    <span class="gsearch__item-title">{{ item.title }}</span>
                    <span class="gsearch__item-meta">
                      {{ LIBRARY_NAMES.get(item.library) ?? item.library }} · {{ item.category }}
                    </span>
                  </span>
                  <AppIcon icon="ms:chevron_right" :size="16" class="gsearch__item-arrow" />
                </button>
              </li>
            </ul>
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
  color: rgb(var(--color-text-secondary-rgb) / 0.55);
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
