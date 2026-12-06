<script setup lang="ts">
import { ref, computed, watch, onMounted, onActivated, onDeactivated } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getChartExamples, getChartCategories } from '@/api/chart-examples'
import type { ChartExample, CategoryStat } from '@/types/chart-examples'
import type { ListFilterState } from '@/types/ui'
import { useResourceFetch } from '@/composables/useResourceFetch'
import { useListFilter } from '@/composables/useListFilter'
import { usePagination } from '@/composables/usePagination'
import TreeSidebar from '@/components/layout/TreeSidebar.vue'
import type { TreeNode } from '@/components/layout/TreeSidebar.vue'
import AppIcon from '@/components/common/AppIcon.vue'
import AppButton from '@/components/common/AppButton.vue'
import EmptyState from '@/components/layout/EmptyState.vue'
import SkeletonGrid from '@/components/layout/SkeletonGrid.vue'
import Pagination from '@/components/layout/Pagination.vue'
import ChartCard from './chart-library/ChartCard.vue'
import ChartLibraryHeader from './chart-library/ChartLibraryHeader.vue'
import MobileCategorySheet from './chart-library/MobileCategorySheet.vue'
import { groupContiguousBy } from '@/utils/group-contiguous'
import { CHART_LIBRARIES } from '@/config/chartLibraries'
import { CHART_LIBRARY_COUNTS } from '@/config/chartLibraryCounts'
import { CHART_LIBRARY_SECTIONS, fitCategoryToGroup } from '@/config/chartLibrarySections'
import { webglCategoryOrder } from '@/chart-examples/webgl-manifest'
import { cesiumCategoryOrder } from '@/chart-examples/cesium-manifest'
import { threeCategoryOrder } from '@/chart-examples/three-manifest'
import { getTrust, verifiedCount } from '@/data/trust'

/** 库元数据：从共享注册表派生（导航下拉与本页单一真源） */
const LIBRARY_META: Record<
  string,
  { name: string; title: string; description: string }
> = Object.fromEntries(
    CHART_LIBRARIES.map((l) => [
      l.id,
      { name: l.name, title: `${l.name} 图表库`, description: l.description },
    ])
  )

const DEFAULT_CATEGORY_ICON = 'apps'

// 移动端分类抽屉：侧栏在 <900px 会挤爆布局（390px 实测视口被撑到 557px），
// 改为底部 sheet 承载同一个 TreeSidebar，桌面端保持原样。
// 底部 sheet 的焦点陷阱与滚动锁在 MobileCategorySheet 内部；
// 页面只保留开关状态，onDeactivated 仍负责在 keep-alive 切走时关掉它。
const mobileFilterOpen = ref(false)

const CATEGORY_ICONS: Record<string, string> = {
  折线图: 'show-chart',
  柱状图: 'bar-chart',
  饼图: 'pie-chart',
  散点图: 'scatter-plot',
  地图: 'public',
  '3D 地图': 'pin-drop',
  地球仪: 'public',
  雷达图: 'radar',
  K线图: 'candlestick-chart',
  盒须图: 'inventory-2',
  热力图: 'grid-3x3',
  关系图: 'fork-right',
  树图: 'account-tree',
  矩形树图: 'apps',
  旭日图: 'wb-sunny',
  桑基图: 'swap-horiz',
  漏斗图: 'filter-alt',
  仪表盘: 'speed',
  象形柱图: 'bar-chart',
  主题河流图: 'water',
  平行坐标: 'align-horizontal-left',
  日历坐标: 'calendar-today',
  数据集: 'storage',
  自定义系列: 'draw',
  动画: 'play-arrow',
  交互: 'ads-click',
  分析: 'search',
  层级: 'layers',
  标注: 'label',
  文章: 'description',
  '3D 柱状图': 'inventory-2',
  '3D 曲面图': 'inventory-2',
  '3D 散点图': 'adjust',
  '3D 路径图': 'route',
  '3D 折线图': 'show-chart',
  '3D 地理坐标': 'public',
  'GL 关系图': 'hub',
  'GL 散点图': 'scatter-plot',
  'GL 路径图': 'route',
  粒子流图: 'auto-awesome',
  图形组件: 'widgets',
  和弦图: 'donut-large',
  // ── AntV / G2Plot 分类图标（与 echarts 共用映射，超出部分在此补充） ──
  案例: 'folder',
  面积图: 'area-chart',
  玫瑰图: 'local-florist',
  gauge: 'speed',
  venn: 'donut-large',
  pattern: 'texture',
  sunburst: 'wb-sunny',
  'multi-view': 'grid-view',
  'radial-bar': 'radar',
  annotation: 'draw',
  stock: 'candlestick-chart',
  brush: 'brush',
  facet: 'grid-on',
  'word-cloud': 'cloud',
  liquid: 'water-drop',
  'column-line': 'stacked-bar-chart',
  box: 'inventory-2',
  basic: 'bar-chart',
  通用: 'apps',
  legend: 'legend-toggle',
  sankey: 'swap-horiz',
  'circle-packing': 'circle',
  bullet: 'speed',
  'tiny-area': 'timeline',
  violin: 'graphic-eq',
  association: 'hub',
  'grouped-column-line': 'bar-chart',
  'bidirectional-bar': 'swap-horiz',
  'stacked-column-line': 'bar-chart',
  'dual-line': 'show-chart',
  waterfall: 'waterfall-chart',
  histogram: 'bar-chart',
  treemap: 'account-tree',
  'custom-shape': 'draw',
  'tiny-column': 'bar-chart',
  'custom-pattern': 'texture',
  chord: 'donut-large',
  'tiny-line': 'show-chart',
  'ring-progress': 'progress-activity',
  progress: 'progress-activity',
  'grouped-stacked-line': 'show-chart',
  tooltip: 'info',
  animation: 'play-arrow',
  funnel: 'filter-alt',
  radar: 'radar',
  label: 'label',
  // ── webgl 语义分类（2026-10-07 分类归并，gen-webgl-registry.mjs NEW_CATEGORIES）──
  'WebGL 入门与绘制': 'draw',
  '矩阵变换与三维世界': 'view-in-ar',
  '纹理与像素处理': 'texture',
  'GLSL 着色器语言': 'code',
  生成艺术: 'auto-awesome',
  动画与交互: 'animation',
  数据可视化应用: 'insights',
  光照与后处理: 'flare',
  '2D 图形算法': 'polyline',
  渲染性能优化: 'speed',
  '3D 场景与地球': 'public',
  // cesium 语义分类
  基础功能: 'foundation',
  图层管理: 'layers',
  视觉特效: 'blur-on',
  进阶特效: 'auto-awesome',
  离线应用: 'cloud-off',
  工具方法: 'construction',
  综合应用: 'hub',
  // three 语义分类（从简单到难）
  基础入门: 'foundation',
  几何与网格: 'deployed_code',
  材质与纹理: 'texture',
  灯光与阴影: 'flare',
  控制与标注: 'control-camera',
  动画与粒子: 'animation',
  加载与资源: 'download',
  着色器与后期: 'gradient',
  物理与音频: 'sports_martial_arts',
  '原生 WebGL': 'code',
  'WebXR 专题': 'vrpano',
  'WebGPU 专题': 'auto_awesome',
  实战与性能: 'workspace-premium',
}

function getCategoryIcon(name: string): string {
  return CATEGORY_ICONS[name] ?? DEFAULT_CATEGORY_ICON
}

defineOptions({
  name: 'ChartLibraryPage',
})

interface ChartLibraryFilters extends ListFilterState {
  search: string
  category: string
}

interface ChartExamplesResult {
  examples: ChartExample[]
  total: number
  totalPages: number
}

// ─── Scroll position persistence for KeepAlive ───
let savedScrollPosition = 0

const route = useRoute()
const router = useRouter()

const library = computed<string>(() => {
  const lib = route.params.library
  return typeof lib === 'string' && lib ? lib : 'echarts'
})

// ─── three 库分区（示例 / WebGPU / 课程 / XR）───
// 四类内容仍共用 three.json，只靠 section 字段分区；WebGPU 独立后主库不再混入 133 条 WebGPU。
// 其他库没有 section，sectionForQuery 返回 undefined，API 行为不变。
type ThreeSection = 'example' | 'webgpu' | 'course' | 'xr'
function readThreeSection(): ThreeSection {
  if (typeof window === 'undefined') return 'example'
  // 只有 three 库的 URL 才认 section，避免别的库带着残留参数进入时误开分区
  if (!window.location.pathname.startsWith('/charts/three')) return 'example'
  const raw = new URLSearchParams(window.location.search).get('section')
  return raw === 'webgpu' || raw === 'course' || raw === 'xr' ? raw : 'example'
}
const threeSection = ref<ThreeSection>(readThreeSection())
const sectionForQuery = computed<ThreeSection | undefined>(() =>
  library.value === 'three' ? threeSection.value : undefined
)
const threeSectionTabs = computed(() => [
  { id: 'example' as const, label: '示例', count: CHART_LIBRARY_COUNTS.three ?? 0 },
  { id: 'webgpu' as const, label: 'WebGPU', count: CHART_LIBRARY_COUNTS.threeWebgpu ?? 0 },
  { id: 'course' as const, label: '课程', count: CHART_LIBRARY_COUNTS.threeCourse ?? 0 },
  { id: 'xr' as const, label: 'XR', count: CHART_LIBRARY_COUNTS.threeXr ?? 0 },
])

// ─── 非 three 库的分区（基础 / 关系 / 3D / 课程…）───
// 分区是“分类集合”的展示层映射，不写进数据；URL 只用 ?group= 记录当前分区。
// 这样新增/删除分类时只需维护 chartLibrarySections.ts，不需要迁移 941 条数据。
type LibraryGroup = string
function readLibraryGroup(lib: string): LibraryGroup {
  if (typeof window === 'undefined') return 'all'
  const groups = CHART_LIBRARY_SECTIONS[lib]
  if (!groups?.length) return 'all'
  const raw = new URLSearchParams(window.location.search).get('group')
  return groups.some((g) => g.id === raw) ? raw! : 'all'
}
const activeGroup = ref<LibraryGroup>(readLibraryGroup(library.value))
const activeSection = computed(() => {
  const groups = CHART_LIBRARY_SECTIONS[library.value] ?? []
  return groups.find((g) => g.id === activeGroup.value) ?? null
})
const activeGroupCategories = computed<string[] | undefined>(() =>
  activeSection.value ? activeSection.value.categories : undefined
)

const meta = computed<{ name: string; title: string; description: string }>(() => {
  return (
    LIBRARY_META[library.value] ?? {
      name: library.value,
      title: `${library.value} 图表库`,
      description: '',
    }
  )
})

// 图表库合法性校验：不在注册表中的库直接显示未找到
const isValidLibrary = computed(() => !!LIBRARY_META[library.value])

// 路由 meta 只能给出静态“图表库”，补上具体库名便于多标签/收藏夹辨识
watch(
  meta,
  (value) => {
    document.title = LIBRARY_META[library.value]
      ? `${value.name} 图表库 - DevCanvas Dataviz`
      : '未找到图表库 - DevCanvas Dataviz'
  },
  { immediate: true }
)

// 沉浸态库必须走各自的命名路由：它们带 meta.hideHeader。
// 统一 push 'ChartExampleDetail' 会命中通用路由（无 hideHeader），导致从列表进入时
// 全局头部与沉浸层同时出现，且沉浸态返回键被头部遮住。
const IMMERSIVE_DETAIL_ROUTES: Record<string, string> = {
  three: 'ChartExampleDetailThree',
  webgl: 'ChartExampleDetailWebGL',
  cesium: 'ChartExampleDetailCesium',
}

function getChartExampleRoute(example: ChartExample) {
  const immersiveName = IMMERSIVE_DETAIL_ROUTES[library.value]
  // 沉浸式路由是 /charts/<library>/:id 的静态段，没有 :library 参数；
  // 再传 library 会被 vue-router 判为无效参数并告警。
  if (immersiveName) {
    return { name: immersiveName, params: { id: example.id } }
  }
  return {
    name: 'ChartExampleDetail',
    params: { library: library.value, id: example.id },
  }
}

// ─── 分类元数据（侧边栏数据源，独立于示例加载） ───
const chartCategories = ref<CategoryStat[]>([])

// tab 计数直接由分类统计求和，不额外请求；切库时分类会重载，计数随之刷新。
const groupTabs = computed(() => {
  const groups = CHART_LIBRARY_SECTIONS[library.value]
  if (!groups?.length) return []
  const counts = new Map(chartCategories.value.map((c) => [c.category, c.count]))
  const allCount = chartCategories.value.reduce((sum, c) => sum + c.count, 0)
  return [
    { id: 'all', label: '全部', count: allCount },
    ...groups.map((g) => ({
      id: g.id,
      label: g.label,
      count: g.categories.reduce((sum, category) => sum + (counts.get(category) ?? 0), 0),
    })),
  ]
})

// 侧边栏只展示当前分区内的分类，避免“tab 选了课程，侧栏还列出全部”。
const visibleCategories = computed(() => {
  const allowed = activeGroupCategories.value
  if (!allowed) return chartCategories.value
  return chartCategories.value.filter((c) => allowed.includes(c.category))
})

async function loadCategories() {
  if (!isValidLibrary.value) {
    chartCategories.value = []
    return
  }
  try {
    const response = await getChartCategories(library.value, sectionForQuery.value)
    chartCategories.value = response.data
  } catch {
    // 分类加载失败时保持当前状态
    chartCategories.value = []
  }
}

// ─── 列表筛选（search + category 防抖 + URL 同步由 useListFilter 管理） ───
const { filters, debouncedFilters } = useListFilter<ChartLibraryFilters>({
  initial: {
    search: '',
    category: '',
  },
  debounce: 300,
  // 筛选状态同步到 URL query（?q=&cat=），刷新/分享可恢复
  syncUrl: true,
  urlKeys: { search: 'q', category: 'cat' },
})

// 分享链接/刷新可能带着与当前分区不匹配的 cat；先收口再请求，避免 API 交集为空。
function normalizeCategoryForActiveGroup() {
  const next = fitCategoryToGroup(filters.category, activeGroupCategories.value)
  if (next !== filters.category) filters.category = next
}

const initialPageSize = 24

// “只看已验证”是库级筛选，必须在 API 分页前执行；只筛当前页会让总数和页数失真。
const verifiedOnly = ref(
  new URLSearchParams(window.location.search).get('verified') === '1'
)
const availableVerified = computed(() => verifiedCount(library.value))

// ─── 数据承载 ref（由 useResourceFetch onSuccess 写入） ───
const examples = ref<ChartExample[]>([])
const total = ref(0)

// 已知资源缺口：不发起注定 404 的图片请求，直接显示“示例图待补”。
// 后续补图时从该集合移除对应 id 即可；运行期其它 404 仍由 @error 进入同一占位态。
const KNOWN_MISSING_THUMBNAILS = new Set([
  'gl-bar3d-music-visualization',
  'gl-graphgl-gpu-layout',
  'points-lines-index',
  'webgpu_particles_soft',
])

// 跟踪缩略图加载失败的示例 id，用于响应式渲染占位符（替代直接 DOM 操作）
const failedThumbnails = ref<Set<string>>(new Set(KNOWN_MISSING_THUMBNAILS))

// 页码从 URL 恢复（刷新/分享保留页码；越界页码由 total 变化时的 clamp 二次请求自愈）
function readInitialPage(): number {
  const n = Number(new URLSearchParams(window.location.search).get('page'))
  return Number.isInteger(n) && n >= 1 ? n : 1
}

// ─── 分页（替代手写 page/total/totalPages ref） ───
// resetOnTotalChange=false：原代码 total 来自 API 响应，total 变化时不重置 page
const { page, totalPages, pageSize, setPage, setPageSize } = usePagination({
  total,
  pageSize: initialPageSize,
  initialPage: readInitialPage(),
  resetOnTotalChange: false,
})

// ─── 资源加载（替代手写 loading/error ref + 简单竞态保护，由 useResourceFetch 提供 last-request-wins） ───
const {
  loading,
  error: fetchError,
  refresh: refreshExamples,
} = useResourceFetch<ChartExamplesResult>(
  async () => {
    if (!isValidLibrary.value) {
      return { examples: [], total: 0, totalPages: 0 }
    }
    const response = await getChartExamples({
      library: library.value,
      page: page.value,
      limit: pageSize.value,
      category: filters.category || undefined,
      categories: activeGroupCategories.value,
      search: debouncedFilters.value.search.trim() || undefined,
      section: sectionForQuery.value,
      verifiedOnly: verifiedOnly.value || undefined,
    })
    return {
      examples: response.data,
      total: response.pagination.total,
      totalPages: response.pagination.totalPages,
    }
  },
  {
    immediate: false,
    watch: [library, page, () => filters.category, () => activeGroup.value, verifiedOnly],
    onSuccess: (data) => {
      examples.value = data.examples
      total.value = data.total
    },
    onError: () => {
      examples.value = []
      total.value = 0
    },
  }
)

// search 防抖变化时：显式重置 page（若非 1，则由 page 变化触发 useResourceFetch 重新加载；
// 若已是 1，则需显式触发加载）。等价于原 watchDebounced 中 page.value = 1 的行为。
watch(
  () => debouncedFilters.value.search,
  () => {
    if (page.value !== 1) {
      setPage(1)
    } else {
      void refreshExamples()
    }
  }
)

// category 变化时：useResourceFetch 的 watch 已自动触发加载；
// 若 page 非 1，setPage(1) 会触发 page watch 再次加载（带新 category 与 page=1）。
watch(
  () => filters.category,
  () => {
    if (page.value !== 1) {
      setPage(1)
    }
  }
)

// 可信筛选切换：回到第一页；URL 用 verified=1 记录，刷新/分享仍生效。
watch(verifiedOnly, (on) => {
  const params = new URLSearchParams(window.location.search)
  if (on) {
    params.set('verified', '1')
  } else {
    params.delete('verified')
  }
  const qs = params.toString()
  window.history.replaceState(
    null,
    '',
    `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`
  )
  if (page.value !== 1) {
    setPage(1)
  } else {
    void refreshExamples()
  }
})

// library 切换时：重置 search + category（等价于原 watch library 中 searchQuery.value='' + activeCategory.value=''），
// 并重新加载分类元数据。
watch(library, () => {
  filters.search = ''
  filters.category = ''
  // 离开 three 时把分区复位，避免下次进入时停留在 WebGPU/课程/XR 却没有 URL 标记
  if (library.value !== 'three' && threeSection.value !== 'example') {
    threeSection.value = 'example'
  }
  // 非 three 库按 URL 恢复分区；切库后先落到“全部”
  activeGroup.value = readLibraryGroup(library.value)
  // 切到没有审计记录的库时自动关闭筛选，避免用户面对空列表却找不到原因
  if (verifiedCount(library.value) === 0) verifiedOnly.value = false
  if (!isValidLibrary.value) return
  void loadCategories()
  // page 重置若触发 useResourceFetch watch 会自动加载；否则显式刷新
  if (page.value !== 1) {
    setPage(1)
  } else {
    void refreshExamples()
  }
})

// 非 three 分区切换：与 three section 一样写 replaceState，不堆历史；清空搜索/分类并回第一页。
// 不依赖 route.query：useListFilter 用 history.replaceState 写 q/cat，router 不会感知；
// 这里同样用 replaceState，避免在浏览器历史里堆积每次 tab 点击。
watch(activeGroup, (group) => {
  if (library.value === 'three') return
  const params = new URLSearchParams(window.location.search)
  if (group === 'all') {
    params.delete('group')
  } else {
    params.set('group', group)
  }
  const qs = params.toString()
  window.history.replaceState(
    null,
    '',
    `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`
  )

  if (filters.search) filters.search = ''
  if (filters.category) filters.category = ''
  if (page.value !== 1) {
    setPage(1)
  } else {
    void refreshExamples()
  }
})

// three 分区切换：清空搜索/分类、回第一页，并把 section 写进 URL（刷新可恢复）。
watch(threeSection, (section) => {
  if (library.value !== 'three') return
  const params = new URLSearchParams(window.location.search)
  if (section === 'example') {
    params.delete('section')
  } else {
    params.set('section', section)
  }
  const qs = params.toString()
  window.history.replaceState(
    null,
    '',
    `${window.location.pathname}${qs ? `?${qs}` : ''}${window.location.hash}`
  )

  if (filters.search) filters.search = ''
  if (filters.category) filters.category = ''
  void loadCategories()
  if (page.value !== 1) {
    setPage(1)
  } else {
    void refreshExamples()
  }
})

// ─── 侧边栏数据（TreeSidebar 适配） ───
// webgl/cesium 的分类接口按数量降序返回；语义分类有既定的教学顺序
// （webglCategoryOrder / cesiumCategoryOrder），这两库按它排序，其余库维持数量降序。
const LIBRARY_CATEGORY_ORDERS: Record<string, string[]> = {
  webgl: webglCategoryOrder,
  cesium: cesiumCategoryOrder,
  three: threeCategoryOrder,
}
const sidebarItems = computed<TreeNode[]>(() => {
  const order = LIBRARY_CATEGORY_ORDERS[library.value]
  const cats = order
    ? [...visibleCategories.value].sort((a, b) => {
        const ia = order.indexOf(a.category)
        const ib = order.indexOf(b.category)
        return (ia === -1 ? order.length : ia) - (ib === -1 ? order.length : ib)
      })
    : visibleCategories.value
  return cats.map((c) => ({
    id: c.category,
    label: c.category,
    icon: getCategoryIcon(c.category),
    count: c.count,
  }))
})

const activeSidebarId = computed(() => filters.category)

// ─── 章节分组条（全部视图） ───
// webgl 库的条目来自逐课时教学源（kaikeba 课程等），同章在数据顺序里连排；
// "全部"视图下按页内连续同分类切段并插分组头，把整屏相似卡变成可扫描的课程结构。
// 选中分类或搜索时不分组（此时分组头无信息量、搜索结果穿插会碎片化）。
const groupedExamples = computed(() => {
  if (library.value !== 'webgl') return null
  if (filters.category) return null
  if (debouncedFilters.value.search.trim()) return null
  return groupContiguousBy(examples.value, (e) => e.category)
})

type ListRow =
  | { kind: 'header'; key: string; count: number }
  | { kind: 'card'; example: ChartExample }

const listRows = computed<ListRow[]>(() => {
  const groups = groupedExamples.value
  if (!groups) return examples.value.map((example) => ({ kind: 'card' as const, example }))
  return groups.flatMap((g) => [
    { kind: 'header' as const, key: g.key, count: g.items.length },
    ...g.items.map((example) => ({ kind: 'card' as const, example })),
  ])
})

function handleSidebarSelect(id: string) {
  // TreeSidebar 的 "全部" 按钮 emit id = allId（默认 'all'）
  filters.category = id === 'all' ? '' : id
  mobileFilterOpen.value = false
}

const sidebarAllCount = computed(() => visibleCategories.value.reduce((sum, c) => sum + c.count, 0))

const errorMessage = computed(() => fetchError.value?.message ?? '加载图表库失败')

// ─── 缩略图 fallback（保留原响应式 Set 逻辑） ───
function getThumbSrc(example: ChartExample): string {
  if (example.thumbnail) return example.thumbnail
  return `/chart-thumbs/${example.id}.webp`
}

function handleThumbError(exampleId: string) {
  if (failedThumbnails.value.has(exampleId)) return
  // 通过创建新 Set 触发响应式更新
  failedThumbnails.value = new Set(failedThumbnails.value).add(exampleId)
}

// ─── 分页事件处理（保留原 scrollTo 顶部行为） ───
function handlePageChange(p: number) {
  setPage(p)
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

// 每页条数切换：setPageSize 回到第 1 页；页码未变（已在第 1 页）时
// useResourceFetch 的 watch 不会触发，需显式刷新
function handlePageSizeChange(n: number) {
  setPageSize(n)
  window.scrollTo({ top: 0, behavior: 'smooth' })
  if (page.value === 1) {
    void refreshExamples()
  }
}

// page 进 URL：与 useListFilter 的 replaceState 口径一致（第 1 页不落参数，保持 URL 干净）
watch(page, (p) => {
  const params = new URLSearchParams(window.location.search)
  if (p <= 1) {
    params.delete('page')
  } else {
    params.set('page', String(p))
  }
  const newSearch = params.toString()
  if (newSearch !== window.location.search.replace(/^\?/, '')) {
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${newSearch ? `?${newSearch}` : ''}${window.location.hash}`
    )
  }
})

// 搜索面板的“按库查看全部”会 push 同一库 + ?q= 的新 query；keep-alive 下
// 组件不会重建，这里把 URL 的变化同步回筛选状态，保证入口真的生效。
// 注意只在 ChartLibrary 路由上同步：进入详情时 route.query 为空，不能把列表筛选清掉。
watch(
  () => route.query,
  (query) => {
    if (route.name !== 'ChartLibrary' || route.params.library !== library.value) return
    const nextSearch = typeof query.q === 'string' ? query.q : ''
    const nextCategory = fitCategoryToGroup(
      typeof query.cat === 'string' ? query.cat : '',
      activeGroupCategories.value
    )
    const nextPage = Number(route.query.page)
    const normalizedPage = Number.isInteger(nextPage) && nextPage >= 1 ? nextPage : 1

    if (nextSearch !== filters.search) {
      filters.search = nextSearch
      // 新关键词重新从第一页开始；page 的 watch 会触发加载
      if (page.value !== 1) setPage(1)
    }
    if (nextCategory !== filters.category) {
      filters.category = nextCategory
      if (page.value !== 1) setPage(1)
    }
    if (normalizedPage !== page.value) {
      setPage(normalizedPage)
    }
  },
  { deep: true }
)

// ─── 生命周期：初始化加载 ───
onMounted(() => {
  if (!isValidLibrary.value) return
  // 先按当前分区剔掉非法 cat，再加载分类；分类回来后再复查一次，
  // 避免后续分类元数据/分区状态变化留下不匹配的筛选值。
  normalizeCategoryForActiveGroup()
  void loadCategories().then(() => {
    normalizeCategoryForActiveGroup()
    void refreshExamples()
  })
})

onActivated(() => {
  if (savedScrollPosition > 0) {
    requestAnimationFrame(() => {
      window.scrollTo({ top: savedScrollPosition, behavior: 'auto' })
    })
  }
})

onDeactivated(() => {
  // keep-alive 切走不会 unmount：必须主动关掉 Teleport 到 body 的 sheet，
  // 否则它会留在新页面上方，滚动锁也不会释放。
  mobileFilterOpen.value = false
  savedScrollPosition = window.scrollY
})

</script>

<template>
  <div class="chart-library-shell">
    <!-- 图表库不存在（已下线，如 d3） -->
    <div v-if="!isValidLibrary" class="chart-library-invalid">
      <!-- 无有效库时页面没有 H1，补一个仅供读屏的页面级标题，避免大纲从 H2 起跳 -->
      <h1 class="sr-only">图表库</h1>
      <EmptyState type="not-found" title="未找到该图表库" description="该图表库已被移除">
        <template #action>
          <AppButton variant="primary" @click="router.push('/charts/echarts')">
            浏览 ECharts 示例
          </AppButton>
        </template>
      </EmptyState>
    </div>

    <template v-else>
      <!-- Left Sidebar -->
      <aside class="chart-library-sidebar">
        <TreeSidebar
          :items="sidebarItems"
          :active-id="activeSidebarId"
          mode="flat"
          :show-all="true"
          all-id="all"
          all-label="全部"
          :all-icon="`ms:${DEFAULT_CATEGORY_ICON}`"
          :all-count="sidebarAllCount"
          title="图表分类"
          title-icon="ms:apps"
          @select="handleSidebarSelect"
        >
          <template #footer>
            <div class="chart-library-sidebar__hint">
              <p>按图表类型筛选 {{ meta.name }} 示例。</p>
            </div>
          </template>
        </TreeSidebar>
      </aside>

      <!-- Right Content -->
      <main class="chart-library-main">
        <!-- three 库分区：示例 / WebGPU / 课程 / XR；其他库不显示 -->
        <div
          v-if="library === 'three'"
          class="chart-library-sections"
          role="tablist"
          aria-label="Three.js 内容分区"
        >
          <button
            v-for="tab in threeSectionTabs"
            :key="tab.id"
            type="button"
            role="tab"
            class="chart-library-sections__tab"
            :class="{ 'is-active': threeSection === tab.id }"
            :aria-selected="threeSection === tab.id"
            @click="threeSection = tab.id"
          >
            <span>{{ tab.label }}</span>
            <span class="chart-library-sections__count">{{ tab.count }}</span>
          </button>
        </div>

        <!-- 非 three 库分区：基础 / 关系 / 3D / 课程…；全部 + 各组，移动端横向滚动 -->
        <div
          v-else-if="groupTabs.length"
          class="chart-library-sections"
          role="tablist"
          :aria-label="`${meta.name} 内容分区`"
        >
          <button
            v-for="tab in groupTabs"
            :key="tab.id"
            type="button"
            role="tab"
            class="chart-library-sections__tab"
            :class="{ 'is-active': activeGroup === tab.id }"
            :aria-selected="activeGroup === tab.id"
            @click="activeGroup = tab.id"
          >
            <span>{{ tab.label }}</span>
            <span class="chart-library-sections__count">{{ tab.count }}</span>
          </button>
        </div>

        <!-- 移动端分类条：替代被隐藏的左侧栏，保持“当前分类 + 总数”可感知 -->
        <div class="chart-library-mobile-bar">
          <button
            type="button"
            class="chart-library-mobile-bar__filter"
            :aria-expanded="mobileFilterOpen"
            @click="mobileFilterOpen = true"
          >
            <AppIcon icon="ms:category" :size="16" />
            {{ filters.category || '全部分类' }}
            <AppIcon icon="ms:expand_more" :size="15" />
          </button>
          <span class="chart-library-mobile-bar__count">{{ total }} 个示例</span>
        </div>

        <div class="chart-library-page">
          <!-- 页头：全部分类时是大头部，选中分类后自动收成子标题条 -->
          <ChartLibraryHeader
            v-model:search="filters.search"
            :name="meta.name"
            :description="meta.description"
            :total="total"
            :category-count="visibleCategories.length"
            :category="filters.category"
            :category-icon="getCategoryIcon(filters.category)"
          />

          <!-- 可信筛选：只展示进入 Top 100 且自动冒烟通过的示例 -->
          <div v-if="availableVerified > 0" class="trust-filter">
            <button
              type="button"
              class="trust-filter__toggle"
              :class="{ 'is-active': verifiedOnly }"
              :aria-pressed="verifiedOnly"
              @click="verifiedOnly = !verifiedOnly"
            >
              <AppIcon :icon="verifiedOnly ? 'ms:check_circle' : 'ms:science'" :size="14" />
              只看已验证
              <span class="trust-filter__count">{{ availableVerified }}</span>
            </button>
            <span class="trust-filter__hint">自动冒烟通过，不代表设计评审</span>
          </div>

          <!-- Loading skeleton -->
          <SkeletonGrid v-if="loading && examples.length === 0" :count="12" />

          <!-- Error -->
          <EmptyState
            v-else-if="fetchError"
            type="error"
            :title="`加载失败：${errorMessage}`"
            show-retry
            @retry="refreshExamples"
          />

          <!-- Empty -->
          <EmptyState v-else-if="examples.length === 0" type="empty" title="未找到匹配的图表" />

          <template v-else>
            <!-- 卡片标题是 H3，这里补一个不可见的 H2 承接层级，读屏大纲不再 H1→H3 跳级 -->
            <h2 class="sr-only">{{ filters.category || meta.name }} 示例列表</h2>
            <div class="chart-grid">
              <template v-for="row in listRows" :key="row.kind === 'header' ? `h-${row.key}` : row.example.id">
                <div v-if="row.kind === 'header'" class="category-section-header">
                  <AppIcon :icon="getCategoryIcon(row.key)" :size="15" />
                  <span class="category-section-header__name">{{ row.key }}</span>
                  <span class="category-section-header__count">{{ row.count }} 个示例</span>
                </div>
                <ChartCard
                  v-else
                  :to="getChartExampleRoute(row.example)"
                  :title="row.example.title"
                  :title-en="row.example.titleEn"
                  :description="row.example.description"
                  :thumb-src="getThumbSrc(row.example)"
                  :thumb-failed="failedThumbnails.has(row.example.id)"
                  :trust="getTrust(library, row.example.id)"
                  @thumb-error="handleThumbError(row.example.id)"
                />
              </template>
            </div>

            <Pagination
              v-if="totalPages > 1"
              :page="page"
              :total-pages="totalPages"
              :total="total"
              :page-size="pageSize"
              @update:page="handlePageChange"
              @update:page-size="handlePageSizeChange"
            />
          </template>
        </div>
      </main>
    </template>

    <!-- 移动端分类底部 sheet：桌面侧栏 <900px 隐藏后，这里提供同一棵分类树 -->
    <MobileCategorySheet
      v-model:open="mobileFilterOpen"
      :items="sidebarItems"
      :active-id="activeSidebarId"
      :all-count="sidebarAllCount"
      :all-icon="DEFAULT_CATEGORY_ICON"
      :library-name="meta.name"
      @select="handleSidebarSelect"
    />
  </div>
</template>

<style scoped>
.chart-library-shell {
  display: flex;
  min-height: calc(100vh - var(--header-height));
  background: rgb(var(--color-background-rgb));
  color: rgb(var(--color-text-rgb));
}

.chart-library-invalid {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: calc(100vh - var(--header-height));
}

/* ─── Left Sidebar ─── */
.chart-library-sidebar {
  width: var(--sidebar-width);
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

.chart-library-sidebar::-webkit-scrollbar {
  width: 6px;
}

.chart-library-sidebar::-webkit-scrollbar-thumb {
  background: rgb(var(--color-border-glass-rgb) / 0.5);
  border-radius: 3px;
}

/* 覆盖 TreeSidebar 默认在 1023px 以下隐藏的行为，保留原页面在所有屏宽都显示侧边栏的设计 */
.chart-library-sidebar :deep(.tree-sidebar) {
  display: flex !important;
}

.chart-library-sidebar__hint {
  margin-top: auto;
  padding: 16px 20px 0;
  font-size: 0.75rem;
  line-height: 1.5;
  color: rgb(var(--color-text-secondary-rgb) / 0.5);
}

/* ─── Right Main ─── */
.chart-library-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

/* three 分区胶囊：与页面 Apple 风圆角/毛玻璃保持一致 */
.chart-library-sections {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  align-self: flex-start;
  max-width: calc(100% - 2 * var(--page-padding-x));
  margin: 18px var(--page-padding-x) 0;
  padding: 0;
  /* 胶囊容器换成发丝下划线：与首页筛选条一致，避免“药丸 tab”这一通用套路 */
  border: 0;
  border-bottom: 1px solid rgb(var(--color-text-rgb) / 0.1);
  border-radius: 0;
  background: transparent;
  box-shadow: none;
  backdrop-filter: none;
  overflow-x: auto;
  overscroll-behavior-x: contain;
  scrollbar-width: none;
}

.chart-library-sections::-webkit-scrollbar {
  display: none;
}

.chart-library-sections__tab {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex-shrink: 0;
  padding: 9px 12px;
  margin-bottom: -1px;
  border: 0;
  border-bottom: 1px solid transparent;
  border-radius: 0;
  background: transparent;
  color: rgb(var(--color-text-secondary-rgb));
  font: inherit;
  font-size: 0.78rem;
  font-weight: 500;
  line-height: 1.2;
  white-space: nowrap;
  cursor: pointer;
  transition:
    color var(--duration-fast) var(--ease-out),
    border-color var(--duration-fast) var(--ease-out);
}

.chart-library-sections__tab:hover {
  color: rgb(var(--color-text-rgb));
}

.chart-library-sections__tab.is-active {
  color: rgb(var(--color-text-rgb));
  border-bottom-color: rgb(var(--color-primary-rgb));
}

.chart-library-sections__count {
  font-size: 0.66rem;
  font-weight: 500;
  opacity: 0.7;
  font-variant-numeric: tabular-nums;
}

.trust-filter {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px 12px;
  margin: 0 0 16px;
}

.trust-filter__toggle {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 5px 9px;
  border: 1px solid rgb(var(--color-text-rgb) / 0.14);
  border-radius: 999px;
  background: transparent;
  color: rgb(var(--color-text-secondary-rgb));
  font-family: var(--font-body);
  font-size: 0.7rem;
  cursor: pointer;
  transition:
    color 0.15s ease,
    border-color 0.15s ease,
    background-color 0.15s ease;
}

.trust-filter__toggle:hover {
  color: rgb(var(--color-text-rgb));
  border-color: rgb(var(--color-text-rgb) / 0.24);
}

.trust-filter__toggle.is-active {
  color: rgb(var(--color-success-rgb));
  border-color: rgb(var(--color-success-rgb) / 0.4);
  background: rgb(var(--color-success-rgb) / 0.1);
}

.trust-filter__count {
  font-family: var(--font-mono);
  font-size: 0.62rem;
  opacity: 0.75;
}

.trust-filter__hint {
  font-size: 0.64rem;
  color: rgb(var(--color-text-secondary-rgb) / 0.66);
}

.chart-library-page {
  flex: 1;
  padding: 28px var(--page-padding-x) 48px;
  background:
    radial-gradient(circle at top right, rgb(var(--color-primary-rgb) / 0.04) 0%, transparent 40%),
    linear-gradient(180deg, transparent 0%, rgb(var(--color-surface-dim-rgb) / 0.3) 100%);
}

/* ─── Chart Grid ─── */
.chart-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
  gap: 24px;
}

/* ─── 章节分组条：webgl 库"全部"视图按连续同分类切段，占满整行 ─── */
.category-section-header {
  grid-column: 1 / -1;
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 6px;
  padding-bottom: 8px;
  border-bottom: 1px solid rgb(var(--color-border-glass-rgb) / 0.15);
  font-size: 13px;
  font-weight: 600;
  color: rgb(var(--color-text-rgb) / 0.85);
}

.category-section-header:first-child {
  margin-top: 0;
}

.category-section-header__count {
  margin-left: auto;
  font-size: 12px;
  font-weight: 400;
  color: rgb(var(--color-text-rgb) / 0.5);
}

/* ─── Responsive ─── */
@media (max-width: 480px) {
  .chart-library-sections {
    margin-top: 14px;
    /* 窄屏下 tab 必然横向溢出，用渐隐提示“还能往右滑”，避免像被硬截断 */
    -webkit-mask-image: linear-gradient(90deg, #000 88%, transparent 100%);
    mask-image: linear-gradient(90deg, #000 88%, transparent 100%);
  }

  .chart-library-sections__tab {
    padding: 8px 11px;
  }
}

/* ─── 移动端分类条 / 底部 sheet ───────────────────────────────────────────── */
.chart-library-mobile-bar {
  display: none;
}


@media (max-width: 900px) {
  .chart-library-sidebar {
    display: none;
  }

  .chart-library-mobile-bar {
    position: sticky;
    top: var(--header-height);
    z-index: 20;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    padding: 10px var(--page-padding-x);
    border-bottom: 1px solid rgb(var(--color-border-glass-rgb) / 0.14);
    background: rgb(var(--color-surface-rgb) / 0.9);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
  }

  .chart-library-mobile-bar__filter {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    max-width: 62vw;
    padding: 8px 12px;
    border: 1px solid rgb(var(--color-border-glass-rgb) / 0.3);
    border-radius: 999px;
    background: rgb(var(--color-surface-container-rgb) / 0.7);
    color: rgb(var(--color-text-rgb));
    font-family: inherit;
    font-size: 0.82rem;
    cursor: pointer;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .chart-library-mobile-bar__count {
    font-family: var(--font-mono);
    font-size: 0.75rem;
    color: rgb(var(--color-text-secondary-rgb));
    white-space: nowrap;
  }

.chart-library-page {
    padding: 20px 16px 40px;
  }

  .trust-filter {
    margin-bottom: 12px;
  }

  .trust-filter__hint {
    display: none;
  }

  .chart-grid {
    grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
    gap: 16px;
  }
}

@media (max-width: 480px) {
  .chart-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }
}
</style>
