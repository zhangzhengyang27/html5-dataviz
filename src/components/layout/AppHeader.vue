<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/common/AppIcon.vue'
import GlobalSearch from '@/components/layout/GlobalSearch.vue'
import { theme, useTheme } from '@/composables/useTheme'
import { CHART_LIBRARIES } from '@/config/chartLibraries'
import { useFocusTrap, useScrollLock } from '@/composables/useOverlay'

const route = useRoute()
const router = useRouter()
const { toggleTheme } = useTheme()

const headerVisible = computed(() => !route.meta.hideHeader)

/** 切换按钮图标：当前暗色显示"切到亮色"，反之亦然 */
const themeIcon = computed(() => (theme.value === 'dark' ? 'ms:light_mode' : 'ms:dark_mode'))
const themeLabel = computed(() => (theme.value === 'dark' ? '切换到亮色主题' : '切换到暗黑主题'))

// ─── 图表库下拉 ─────────────────────────────────────────────────────────────
const libMenuOpen = ref(false)
const libTriggerRef = ref<HTMLButtonElement | null>(null)
const libMenuRef = ref<HTMLElement | null>(null)

// ─── 移动端导航抽屉 ─────────────────────────────────────────────────────────
// 900px 以下顶部导航横向溢出（390px 实测右边界 758px），改为汉堡菜单；
// 用 Teleport + 自身样式而不是 el-drawer，避免为一个小面板引入整套 overlay 依赖。
const mobileNavOpen = ref(false)
const mobileNavPanel = ref<HTMLElement | null>(null)
const mobileNavClose = ref<HTMLButtonElement | null>(null)

/** 每个库固定一个图标：移动端列表密度高，逐库配置 icon 收益不大 */
const LIB_ICONS: Record<string, string> = {
  echarts: 'ms:bar_chart',
  antv: 'ms:pie_chart',
  three: 'ms:view_in_ar',
  webgl: 'ms:grid_on',
  cesium: 'ms:public',
}

function libIcon(id: string): string {
  return LIB_ICONS[id] ?? 'ms:bar_chart'
}

function toggleMobileNav() {
  mobileNavOpen.value = !mobileNavOpen.value
}

function closeMobileNav() {
  mobileNavOpen.value = false
}

/** 库按导航形态分组：下拉组收进"图表库"，standalone 组渲染为顶级导航项（如 Three.js） */
const dropdownLibs = CHART_LIBRARIES.filter((l) => l.nav !== 'standalone')
const standaloneLibs = CHART_LIBRARIES.filter((l) => l.nav === 'standalone')

const currentLibId = computed(() =>
  route.path.startsWith('/charts') ? String(route.params.library ?? '') : ''
)

/** "图表库"高亮：处于 charts 路由且当前库属于下拉组（/charts/three 归 Three.js 顶级项） */
const chartsActive = computed(
  () => route.path.startsWith('/charts') && dropdownLibs.some((l) => l.id === currentLibId.value)
)

function isCurrentLib(id: string): boolean {
  return chartsActive.value && currentLibId.value === id
}

function isStandaloneActive(id: string): boolean {
  return route.path.startsWith(`/charts/${id}`)
}

function toggleLibMenu() {
  libMenuOpen.value = !libMenuOpen.value
  if (libMenuOpen.value) void nextTick(() => focusLibItem(0))
}

function focusLibItem(index: number): void {
  const items = libMenuRef.value?.querySelectorAll<HTMLButtonElement>('.app-header__lib-item')
  if (!items?.length) return
  items[(index + items.length) % items.length]?.focus()
}

function closeLibMenu(restoreFocus = false): void {
  libMenuOpen.value = false
  if (restoreFocus) void nextTick(() => libTriggerRef.value?.focus())
}

function onLibTriggerKeydown(event: KeyboardEvent): void {
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault()
    libMenuOpen.value = true
    void nextTick(() => focusLibItem(event.key === 'ArrowUp' ? -1 : 0))
  } else if (event.key === 'Escape') {
    closeLibMenu()
  }
}

function onLibMenuKeydown(event: KeyboardEvent): void {
  if (event.key === 'Escape') {
    event.preventDefault()
    closeLibMenu(true)
    return
  }
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
  event.preventDefault()
  const items = Array.from(
    libMenuRef.value?.querySelectorAll<HTMLButtonElement>('.app-header__lib-item') ?? []
  )
  if (!items.length) return
  const current = items.indexOf(document.activeElement as HTMLButtonElement)
  const next =
    event.key === 'ArrowDown'
      ? (current + 1 + items.length) % items.length
      : (current - 1 + items.length) % items.length
  items[next]?.focus()
}

function goLibrary(id: string) {
  libMenuOpen.value = false
  if (currentLibId.value === id) return
  router.push({ name: 'ChartLibrary', params: { library: id } })
}

function onDocClick(e: MouseEvent) {
  if (libMenuOpen.value && !(e.target as HTMLElement).closest('.app-header__lib-dropdown')) {
    libMenuOpen.value = false
  }
}

function onRouteChange() {
  libMenuOpen.value = false
  closeMobileNav()
}

// Esc 优先关闭最上层的库下拉；移动端抽屉由自身焦点陷阱 + 这里兜底
function onKeydown(e: KeyboardEvent) {
  if (e.key !== 'Escape') return
  if (libMenuOpen.value) {
    closeLibMenu(true)
    return
  }
  closeMobileNav()
}

// afterEach 的注销函数必须保存并在卸载时调用：AppHeader 随 hideHeader 反复挂载/卸载，
// 只注册不注销会让监听器随挂载次数无界累积
let unregisterRouteHook: (() => void) | null = null

onMounted(() => {
  document.addEventListener('click', onDocClick)
  document.addEventListener('keydown', onKeydown)
  // 路由变化（含切库/进详情）时收起下拉
  unregisterRouteHook = router.afterEach(onRouteChange)
})

// 引用计数滚动锁 + 焦点陷阱：移动抽屉打开时 Tab 不会跑到背景首页；
// 关闭后焦点还给汉堡按钮。useOverlay 内部会在卸载时自动释放。
useScrollLock(mobileNavOpen)
useFocusTrap(mobileNavPanel, mobileNavOpen, mobileNavClose)

onBeforeUnmount(() => {
  document.removeEventListener('click', onDocClick)
  document.removeEventListener('keydown', onKeydown)
  unregisterRouteHook?.()
  unregisterRouteHook = null
})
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
            to="/"
            class="app-header__link"
            :class="{ 'app-header__link--active': route.path === '/' }"
          >
            <AppIcon icon="ms:dashboard" :size="16" />
            首页
          </RouterLink>

          <!-- 图表库：下拉切换已开放的图表库 -->
          <div class="app-header__lib-dropdown">
            <button
              ref="libTriggerRef"
              type="button"
              class="app-header__link app-header__lib-trigger"
              :class="{ 'app-header__link--active': chartsActive }"
              aria-haspopup="menu"
              :aria-expanded="libMenuOpen"
              @click="toggleLibMenu"
              @keydown="onLibTriggerKeydown"
            >
              <AppIcon icon="ms:bar_chart" :size="16" />
              图表库
              <AppIcon
                icon="ms:expand_more"
                :size="15"
                class="app-header__lib-caret"
                :class="{ 'app-header__lib-caret--open': libMenuOpen }"
              />
            </button>
            <Transition name="lib-menu">
              <div
                ref="libMenuRef"
                v-if="libMenuOpen"
                class="app-header__lib-menu"
                role="menu"
                @keydown="onLibMenuKeydown"
              >
                <button
                  v-for="lib in dropdownLibs"
                  :key="lib.id"
                  type="button"
                  role="menuitem"
                  class="app-header__lib-item"
                  :class="{ 'app-header__lib-item--current': isCurrentLib(lib.id) }"
                  @click="goLibrary(lib.id)"
                >
                  <span class="app-header__lib-badge">{{ lib.name.charAt(0).toUpperCase() }}</span>
                  <span class="app-header__lib-name">{{ lib.name }}</span>
                  <AppIcon
                    v-if="isCurrentLib(lib.id)"
                    icon="ms:check"
                    :size="16"
                    class="app-header__lib-check"
                  />
                </button>
              </div>
            </Transition>
          </div>

          <!-- 独立导航库（如 Three.js）：顶级入口，不进图表库下拉 -->
          <RouterLink
            v-for="lib in standaloneLibs"
            :key="lib.id"
            :to="`/charts/${lib.id}`"
            class="app-header__link"
            :class="{ 'app-header__link--active': isStandaloneActive(lib.id) }"
          >
            <AppIcon icon="ms:view_in_ar" :size="16" />
            {{ lib.name }}
          </RouterLink>

          <RouterLink
            to="/bigscreen"
            class="app-header__link"
            :class="{ 'app-header__link--active': route.path.startsWith('/bigscreen') }"
          >
            <AppIcon icon="ms:monitor" :size="16" />
            大屏
          </RouterLink>
        </nav>
        <GlobalSearch />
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
        <button
          class="app-header__menu-btn"
          type="button"
          title="打开导航"
          aria-label="打开导航"
          :aria-expanded="mobileNavOpen"
          @click="toggleMobileNav"
        >
          <AppIcon :icon="mobileNavOpen ? 'ms:close' : 'ms:menu'" :size="20" />
        </button>
      </div>
    </div>
  </header>

  <!-- 移动端导航：900px 以下顶部 nav 隐藏，改由该抽屉承载全部入口 -->
  <Teleport to="body">
    <Transition name="mobile-nav">
      <div v-if="mobileNavOpen" class="mobile-nav" @click.self="closeMobileNav">
        <aside
          ref="mobileNavPanel"
          class="mobile-nav__panel"
          role="dialog"
          aria-modal="true"
          aria-label="站点导航"
          tabindex="-1"
        >
          <div class="mobile-nav__head">
            <RouterLink to="/" class="app-header__brand" @click="closeMobileNav">
              <span class="app-header__brand-text">DevCanvas</span>
              <span class="app-header__brand-sub">Dataviz</span>
            </RouterLink>
            <button
              ref="mobileNavClose"
              class="mobile-nav__close"
              type="button"
              aria-label="关闭导航"
              @click="closeMobileNav"
            >
              <AppIcon icon="ms:close" :size="20" />
            </button>
          </div>

          <nav class="mobile-nav__list">
            <RouterLink
              to="/"
              class="mobile-nav__item"
              :class="{ 'mobile-nav__item--active': route.path === '/' }"
              @click="closeMobileNav"
            >
              <AppIcon icon="ms:home" :size="20" />
              首页
            </RouterLink>

            <p class="mobile-nav__label">图表库</p>
            <RouterLink
              v-for="lib in CHART_LIBRARIES"
              :key="lib.id"
              :to="`/charts/${lib.id}`"
              class="mobile-nav__item"
              :class="{ 'mobile-nav__item--active': route.path.startsWith(`/charts/${lib.id}`) }"
              @click="closeMobileNav"
            >
              <AppIcon :icon="libIcon(lib.id)" :size="20" />
              {{ lib.name }}
            </RouterLink>

            <p class="mobile-nav__label">更多</p>
            <RouterLink
              to="/bigscreen"
              class="mobile-nav__item"
              :class="{ 'mobile-nav__item--active': route.path.startsWith('/bigscreen') }"
              @click="closeMobileNav"
            >
              <AppIcon icon="ms:monitor" :size="20" />
              大屏模板
            </RouterLink>
          </nav>

          <div class="mobile-nav__foot">
            <AppIcon icon="ms:science" :size="16" />
            <span>本地化示例，离线可用</span>
          </div>
        </aside>
      </div>
    </Transition>
  </Teleport>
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

.app-header__link {
  position: relative;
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

/* 激活态改成下划线：色块胶囊在首屏会形成第二个“按钮”，与页面内的下划线 tab 语言也不一致 */
.app-header__link--active {
  color: rgb(var(--color-text-rgb));
  background: transparent;
}

.app-header__link--active::after {
  content: '';
  position: absolute;
  left: 16px;
  right: 16px;
  bottom: 1px;
  height: 1.5px;
  background: rgb(var(--color-primary-rgb));
}

/* ── 图表库下拉 ─────────────────────────────────────────────────────────── */
.app-header__lib-dropdown {
  position: relative;
}

.app-header__lib-trigger {
  cursor: pointer;
  font-family: inherit;
  border: none;
  background: transparent;
}

.app-header__lib-caret {
  transition: transform 0.2s ease;
  margin-left: -2px;
}

.app-header__lib-caret--open {
  transform: rotate(180deg);
}

.app-header__lib-menu {
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  min-width: 180px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 6px;
  border-radius: var(--radius-lg);
  border: 1px solid rgb(var(--color-border-glass-rgb) / var(--color-border-glass-alpha, 1));
  background: rgb(var(--color-surface-rgb) / 0.96);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  box-shadow: 0 12px 32px rgb(var(--color-shadow-rgb) / 0.16);
  z-index: 60;
}

.app-header__lib-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 12px;
  border: none;
  border-radius: var(--radius-sm, 8px);
  background: transparent;
  font-family: inherit;
  font-size: 0.875rem;
  color: rgb(var(--color-text-secondary-rgb));
  cursor: pointer;
  text-align: left;
  transition:
    color 0.15s ease,
    background-color 0.15s ease;
}

.app-header__lib-item:hover {
  color: rgb(var(--color-text-rgb));
  background: rgb(var(--color-border-glass-rgb) / 0.08);
}

.app-header__lib-item--current {
  color: rgb(var(--color-primary-rgb));
  background: rgb(var(--color-primary-rgb) / 0.1);
}

.app-header__lib-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  flex-shrink: 0;
  border-radius: 6px;
  font-family: var(--font-heading);
  font-size: 0.75rem;
  font-weight: 700;
  color: rgb(var(--color-primary-rgb));
  background: rgb(var(--color-primary-rgb) / 0.12);
}

.app-header__lib-name {
  flex: 1;
}

.app-header__lib-check {
  color: rgb(var(--color-primary-rgb));
}

/* 下拉过渡（纯 CSS，rAF 冻结环境下功能不受影响） */
.lib-menu-enter-active,
.lib-menu-leave-active {
  transition:
    opacity 0.15s ease,
    transform 0.15s ease;
}

.lib-menu-enter-from,
.lib-menu-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}

@media (prefers-reduced-motion: reduce) {
  .lib-menu-enter-active,
  .lib-menu-leave-active {
    transition: none;
  }
}

/* ── 移动端导航 ──────────────────────────────────────────────────────────── */
.app-header__theme-btn,
.app-header__menu-btn {
  display: none;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: none;
  border-radius: 10px;
  background: transparent;
  color: rgb(var(--color-text-secondary-rgb));
  cursor: pointer;
}

/* 主题切换在所有断点都保留（桌面此前没有可见按钮样式，只剩一个裸图标） */
.app-header__theme-btn {
  display: inline-flex;
}

.app-header__theme-btn:hover,
.app-header__menu-btn:hover {
  background: rgb(var(--color-border-glass-rgb) / 0.08);
  color: rgb(var(--color-text-rgb));
}

.mobile-nav {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  justify-content: flex-end;
  background: rgb(0 0 0 / 0.42);
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
}

.mobile-nav__panel {
  display: flex;
  flex-direction: column;
  width: min(340px, 86vw);
  height: 100%;
  height: 100dvh;
  padding: calc(20px + env(safe-area-inset-top)) 20px
    calc(20px + env(safe-area-inset-bottom));
  background: rgb(var(--color-surface-rgb));
  border-left: 1px solid rgb(var(--color-border-glass-rgb) / 0.2);
  box-shadow: -24px 0 60px rgb(var(--color-shadow-rgb) / 0.24);
  overflow-y: auto;
}

.mobile-nav__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0 4px 18px;
  border-bottom: 1px solid rgb(var(--color-border-glass-rgb) / 0.14);
}

.mobile-nav__close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  padding: 0;
  border: none;
  border-radius: 10px;
  background: rgb(var(--color-border-glass-rgb) / 0.08);
  color: rgb(var(--color-text-secondary-rgb));
  cursor: pointer;
}

.mobile-nav__list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding: 18px 0;
}

.mobile-nav__label {
  margin: 16px 0 6px;
  padding: 0 12px;
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgb(var(--color-text-secondary-rgb) / 0.65);
}

.mobile-nav__item {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 46px;
  padding: 0 12px;
  border-radius: 12px;
  font-size: 0.95rem;
  color: rgb(var(--color-text-secondary-rgb));
  text-decoration: none;
  transition:
    color 0.15s ease,
    background-color 0.15s ease;
}

.mobile-nav__item:hover {
  color: rgb(var(--color-text-rgb));
  background: rgb(var(--color-border-glass-rgb) / 0.08);
}

.mobile-nav__item--active {
  color: rgb(var(--color-primary-rgb));
  background: rgb(var(--color-primary-rgb) / 0.1);
}

.mobile-nav__foot {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: auto;
  padding: 16px 12px 0;
  border-top: 1px solid rgb(var(--color-border-glass-rgb) / 0.14);
  font-size: 0.78rem;
  color: rgb(var(--color-text-secondary-rgb) / 0.7);
}

.mobile-nav-enter-active,
.mobile-nav-leave-active {
  transition: opacity 0.2s ease;
}

.mobile-nav-enter-active .mobile-nav__panel,
.mobile-nav-leave-active .mobile-nav__panel {
  transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}

.mobile-nav-enter-from,
.mobile-nav-leave-to {
  opacity: 0;
}

.mobile-nav-enter-from .mobile-nav__panel,
.mobile-nav-leave-to .mobile-nav__panel {
  transform: translateX(100%);
}

@media (max-width: 900px) {
  .app-header__inner {
    padding: 0 var(--space-4);
  }

  .app-header__nav,
  .app-header__divider {
    display: none;
  }

  .app-header__menu-btn {
    display: inline-flex;
  }
}

@media (max-width: 480px) {
  .app-header__brand-text {
    font-size: 1rem;
  }

  .app-header__brand-sub {
    font-size: 0.8rem;
  }
}

@media (prefers-reduced-motion: reduce) {
  .mobile-nav-enter-active,
  .mobile-nav-leave-active,
  .mobile-nav-enter-active .mobile-nav__panel,
  .mobile-nav-leave-active .mobile-nav__panel {
    transition: none;
  }
}
</style>
