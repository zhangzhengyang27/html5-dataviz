<script setup lang="ts">
/**
 * 任务型集合详情页。
 *
 * 集合只存 id；页面用现有图表/大屏数据解析标题、缩略图与分类，
 * 保证“集合里说能打开”与详情页实际存在是同一条数据链。
 */
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import AppIcon from '@/components/common/AppIcon.vue'
import { getChartExample } from '@/api/chart-examples'
import { bigscreenList } from '@/config/bigscreenData'
import { CHART_LIBRARIES } from '@/config/chartLibraries'
import { COLLECTIONS, getCollection, type Collection, type CollectionItem } from '@/data/collections'

interface ResolvedItem extends CollectionItem {
  title: string
  description?: string
  category: string
  thumbnail?: string | null
  libraryName: string
}

const route = useRoute()
const collection = computed(() => getCollection(String(route.params.id)))
const collectionIndex = computed(() =>
  COLLECTIONS.findIndex((item) => item.id === collection.value?.id)
)
const items = ref<ResolvedItem[]>([])
const loading = ref(false)
const error = ref('')

const libraryNames = new Map(CHART_LIBRARIES.map((lib) => [lib.id, lib.name]))

const coverageLabel = computed(() => {
  const libraries = new Set(collection.value?.items.map((item) => item.library) ?? [])
  if (libraries.size !== 1) return `${libraries.size} 个库 / 场景`
  const only = [...libraries][0]
  return only === 'bigscreen' ? '大屏模板' : `${libraryNames.get(only) ?? only} 单库`
})

function chartRoute(item: CollectionItem) {
  if (item.type === 'bigscreen') {
    return { name: 'BigScreenDetail', params: { id: item.id } }
  }
  if (item.library === 'three') {
    return { name: 'ChartExampleDetailThree', params: { id: item.id } }
  }
  if (item.library === 'webgl') {
    return { name: 'ChartExampleDetailWebGL', params: { id: item.id } }
  }
  if (item.library === 'cesium') {
    return { name: 'ChartExampleDetailCesium', params: { id: item.id } }
  }
  // 通用详情路由已随 echarts/antv 示例下架移除：未知库退回该库的列表页，不让路由解析抛错
  return { name: 'ChartLibrary', params: { library: item.library } }
}

async function hydrate(target: Collection | undefined): Promise<void> {
  if (!target) return
  loading.value = true
  error.value = ''
  try {
    items.value = await Promise.all(
      target.items.map(async (item): Promise<ResolvedItem> => {
        if (item.type === 'bigscreen') {
          const screen = bigscreenList.find((candidate) => candidate.id === item.id)
          if (!screen) throw new Error(`大屏不存在：${item.id}`)
          return {
            ...item,
            title: screen.title,
            description: screen.description,
            category: screen.category,
            thumbnail: screen.thumbnail,
            libraryName: '大屏模板',
          }
        }
        const chart = await getChartExample(item.id, item.library)
        return {
          ...item,
          title: chart.title,
          description: chart.description,
          category: chart.category,
          thumbnail: chart.thumbnail,
          libraryName: libraryNames.get(item.library) ?? item.library,
        }
      })
    )
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '集合内容加载失败'
    items.value = []
  } finally {
    loading.value = false
  }
}

watch(collection, (value) => void hydrate(value), { immediate: true })
</script>

<template>
  <div v-if="collection" class="collection-page">
    <div class="collection-topbar">
      <RouterLink to="/" class="collection-back">
        <AppIcon icon="ms:arrow_back" :size="16" />
        返回首页
      </RouterLink>
      <span class="collection-code">
        Scenario {{ String(collectionIndex + 1).padStart(2, '0') }} / {{ String(COLLECTIONS.length).padStart(2, '0') }}
      </span>
    </div>

    <header class="collection-hero">
      <div class="collection-hero__copy">
        <p class="collection-eyebrow">任务型集合 · {{ collection.items.length }} 个条目</p>
        <h1 class="collection-title">{{ collection.title }}</h1>
        <p class="collection-desc">{{ collection.description }}</p>
        <dl class="collection-meta">
          <div>
            <dt>适合</dt>
            <dd>{{ collection.audience }}</dd>
          </div>
          <div>
            <dt>覆盖</dt>
            <dd>{{ coverageLabel }}</dd>
          </div>
        </dl>
      </div>
      <figure class="collection-cover">
        <img :src="collection.cover" :alt="`${collection.title} 集合封面`" decoding="async" />
        <figcaption>{{ collection.title }} · 场景封面</figcaption>
      </figure>
    </header>

    <section class="collection-body" aria-labelledby="collection-items-title">
      <div class="collection-body__head">
        <h2 id="collection-items-title" class="collection-body__title">从这些开始</h2>
        <span class="collection-body__count">
          {{ loading ? '正在解析…' : `${items.length} 个可打开条目` }}
        </span>
      </div>

      <p v-if="loading" class="collection-state">正在解析示例元数据…</p>
      <p v-else-if="error" class="collection-state collection-state--error">
        集合内容加载失败：{{ error }}
      </p>

      <div v-else class="collection-grid">
        <RouterLink
          v-for="(item, index) in items"
          :key="`${item.type}-${item.id}`"
          :to="chartRoute(item)"
          class="collection-item"
        >
          <div class="collection-item__media">
            <img
              v-if="item.thumbnail"
              :src="item.thumbnail"
              :alt="`${item.title} 预览`"
              loading="lazy"
              decoding="async"
            />
            <div v-else class="collection-item__placeholder">
              <AppIcon
                :icon="item.type === 'bigscreen' ? 'ms:desktop_windows' : 'ms:insert_chart'"
                :size="22"
              />
            </div>
            <span class="collection-item__index">{{ String(index + 1).padStart(2, '0') }}</span>
          </div>

          <div class="collection-item__body">
            <p class="collection-item__meta">
              <span>{{ item.libraryName }}</span>
              <span aria-hidden="true">·</span>
              <span>{{ item.category }}</span>
            </p>
            <h3 class="collection-item__title">{{ item.title }}</h3>
            <p class="collection-item__reason">{{ item.reason }}</p>
            <span class="collection-item__cta">
              打开示例
              <AppIcon icon="ms:arrow_forward" :size="15" />
            </span>
          </div>
        </RouterLink>
      </div>
    </section>

    <footer class="collection-footer">
      <RouterLink to="/" class="collection-back">
        <AppIcon icon="ms:arrow_back" :size="16" />
        返回全部场景
      </RouterLink>
      <p>示例版权归各上游作者所有，集合仅提供任务视角的索引。</p>
    </footer>
  </div>

  <div v-else class="collection-empty">
    <p class="collection-eyebrow">Scenario not found</p>
    <h1>这个集合不存在</h1>
    <p>可能链接已失效，回到首页按场景重新选择。</p>
    <RouterLink to="/" class="collection-empty__link">返回首页</RouterLink>
  </div>
</template>

<style scoped>
.collection-page {
  max-width: 1180px;
  margin: 0 auto;
  padding: 34px 32px 80px;
  color: rgb(var(--color-text-rgb));
}

.collection-topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding-bottom: 18px;
  border-bottom: 1px solid rgb(var(--color-text-rgb) / 0.08);
}

.collection-back {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: rgb(var(--color-text-secondary-rgb));
  font-size: 0.78rem;
  text-decoration: none;
  transition: color 0.2s ease;
}

.collection-back:hover {
  color: rgb(var(--color-primary-rgb));
}

.collection-code {
  font-family: var(--font-mono);
  font-size: 0.62rem;
  letter-spacing: 0.08em;
  color: rgb(var(--color-text-secondary-rgb) / 0.7);
  text-transform: uppercase;
}

.collection-hero {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 390px;
  gap: 56px;
  align-items: end;
  padding: 52px 0 48px;
}

.collection-eyebrow {
  margin: 0 0 10px;
  font-family: var(--font-mono);
  font-size: 0.64rem;
  letter-spacing: 0.09em;
  text-transform: uppercase;
  color: rgb(var(--color-primary-rgb) / 0.9);
}

.collection-title {
  margin: 0 0 14px;
  font-family: var(--font-display);
  font-size: clamp(2.2rem, 4.4vw, 3.6rem);
  font-weight: 500;
  letter-spacing: -0.035em;
  line-height: 1.05;
}

.collection-desc {
  max-width: 620px;
  margin: 0;
  font-size: 0.98rem;
  line-height: 1.7;
  color: rgb(var(--color-text-secondary-rgb));
}

.collection-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 30px;
  margin: 28px 0 0;
}

.collection-meta div {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

.collection-meta dt {
  font-family: var(--font-mono);
  font-size: 0.6rem;
  letter-spacing: 0.08em;
  color: rgb(var(--color-text-secondary-rgb) / 0.65);
  text-transform: uppercase;
}

.collection-meta dd {
  margin: 0;
  font-size: 0.8rem;
  color: rgb(var(--color-text-rgb) / 0.82);
}

.collection-cover {
  margin: 0;
  border: 1px solid rgb(var(--color-text-rgb) / 0.1);
  border-radius: 14px;
  overflow: hidden;
  background: rgb(var(--color-surface-rgb) / 0.45);
  box-shadow: 0 16px 36px rgb(var(--color-text-rgb) / 0.06);
}

.collection-cover img {
  display: block;
  width: 100%;
  aspect-ratio: 16 / 10;
  object-fit: cover;
}

.collection-cover figcaption {
  padding: 10px 12px;
  border-top: 1px solid rgb(var(--color-text-rgb) / 0.07);
  font-family: var(--font-mono);
  font-size: 0.6rem;
  color: rgb(var(--color-text-secondary-rgb) / 0.75);
}

.collection-body {
  border-top: 1px solid rgb(var(--color-text-rgb) / 0.1);
  padding-top: 26px;
}

.collection-body__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 20px;
  margin-bottom: 18px;
}

.collection-body__title {
  margin: 0;
  font-family: var(--font-heading);
  font-size: 1.35rem;
  font-weight: 600;
  letter-spacing: -0.015em;
}

.collection-body__count {
  font-family: var(--font-mono);
  font-size: 0.64rem;
  color: rgb(var(--color-text-secondary-rgb) / 0.8);
}

.collection-state {
  padding: 36px 0;
  color: rgb(var(--color-text-secondary-rgb));
  font-size: 0.86rem;
}

.collection-state--error {
  color: rgb(var(--color-primary-rgb));
}

.collection-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.collection-item {
  display: grid;
  grid-template-columns: 148px minmax(0, 1fr);
  min-height: 132px;
  overflow: hidden;
  border: 1px solid rgb(var(--color-text-rgb) / 0.1);
  border-radius: 12px;
  background: rgb(var(--color-surface-rgb) / 0.38);
  color: inherit;
  text-decoration: none;
  transition:
    border-color 0.2s ease,
    background 0.2s ease,
    transform 0.2s ease,
    box-shadow 0.2s ease;
}

.collection-item:hover {
  border-color: rgb(var(--color-primary-rgb) / 0.32);
  background: rgb(var(--color-surface-rgb));
  box-shadow: 0 8px 22px rgb(var(--color-text-rgb) / 0.06);
  transform: translateY(-2px);
}

.collection-item__media {
  position: relative;
  min-height: 132px;
  background: rgb(var(--color-surface-container-rgb));
}

.collection-item__media img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.collection-item__placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  color: rgb(var(--color-primary-rgb) / 0.6);
}

.collection-item__index {
  position: absolute;
  top: 8px;
  left: 8px;
  padding: 2px 5px;
  border-radius: 4px;
  background: rgb(16 14 12 / 0.55);
  color: rgb(255 255 255 / 0.88);
  font-family: var(--font-mono);
  font-size: 0.58rem;
  letter-spacing: 0.05em;
  backdrop-filter: blur(6px);
}

.collection-item__body {
  display: flex;
  flex-direction: column;
  min-width: 0;
  padding: 13px 14px 12px;
}

.collection-item__meta {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin: 0 0 6px;
  font-family: var(--font-mono);
  font-size: 0.6rem;
  color: rgb(var(--color-text-secondary-rgb) / 0.75);
}

.collection-item__title {
  margin: 0 0 6px;
  overflow: hidden;
  font-family: var(--font-heading);
  font-size: 0.98rem;
  font-weight: 600;
  letter-spacing: -0.01em;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.collection-item__reason {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  margin: 0 0 10px;
  font-size: 0.76rem;
  line-height: 1.5;
  color: rgb(var(--color-text-secondary-rgb));
}

.collection-item__cta {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  margin-top: auto;
  font-family: var(--font-mono);
  font-size: 0.62rem;
  color: rgb(var(--color-primary-rgb) / 0.9);
}

.collection-item:hover .collection-item__cta {
  text-decoration: underline;
}

.collection-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  margin-top: 42px;
  padding-top: 18px;
  border-top: 1px solid rgb(var(--color-text-rgb) / 0.08);
}

.collection-footer p {
  margin: 0;
  font-size: 0.7rem;
  color: rgb(var(--color-text-secondary-rgb) / 0.7);
}

.collection-empty {
  max-width: 640px;
  margin: 0 auto;
  padding: 100px 32px;
  color: rgb(var(--color-text-rgb));
}

.collection-empty h1 {
  margin: 0 0 10px;
  font-family: var(--font-display);
  font-size: 2.2rem;
  font-weight: 500;
}

.collection-empty p:not(.collection-eyebrow) {
  color: rgb(var(--color-text-secondary-rgb));
}

.collection-empty__link {
  display: inline-block;
  margin-top: 18px;
  color: rgb(var(--color-primary-rgb));
}

@media (max-width: 1024px) {
  .collection-hero {
    grid-template-columns: minmax(0, 1fr) 300px;
    gap: 32px;
  }

  .collection-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 820px) {
  .collection-page {
    padding: 24px 20px 64px;
  }

  .collection-hero {
    grid-template-columns: 1fr;
    gap: 24px;
    padding: 36px 0 32px;
  }

  .collection-cover {
    max-width: 460px;
  }

  .collection-body__head {
    align-items: flex-start;
    flex-direction: column;
    gap: 6px;
  }

  .collection-item {
    grid-template-columns: 112px minmax(0, 1fr);
    min-height: 116px;
  }

  .collection-item__media {
    min-height: 116px;
  }

  .collection-footer {
    align-items: flex-start;
    flex-direction: column;
    gap: 10px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .collection-item {
    transition: none;
  }
}
</style>
