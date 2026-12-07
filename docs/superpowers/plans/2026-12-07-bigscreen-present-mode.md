# 大屏演示模式（单屏放映）实施计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 为 22 个大屏模板新增"单屏放映"模式：独立路由 `/bigscreen/:id/present`，绝对纯净画面（无任何站点 UI），键盘切换上一个 / 下一个，浏览器全屏集成，Esc 退出回详情页。

**Architecture:** 新建 `BigScreenPresentPage.vue`，复用 `bigscreenComponentMap` 的屏组件与 `BIGSCREEN_FIT_KEY` 注入机制；fit 本地偏好与异步组件解析从详情页抽取为共享工具（`fit.ts` / `bigscreenComponents.ts`），详情页同步改用；键盘状态机与全屏状态机在放映页内自治（Esc 抑制窗口沿用详情页既有模式）。

**Tech Stack:** Vue 3.5 + vue-router（memory history 单测）+ Vitest（happy-dom）+ Playwright 冒烟。

**Spec:** `docs/superpowers/specs/2026-12-07-bigscreen-present-mode-design.md`（实现前先读；本计划从它论证）

## Global Constraints

- 运行时零外链：放映页不新增依赖、字体、域名请求（package.json 不动）。
- `src/views/bigscreen/**` 改动范围 = 只新增 `BigScreenPresentPage.vue` 与其测试；`BigScreenDetailPage.vue` 只加「演示」按钮与改用共享工具；其余大屏文件不动。
- PC-only：验收宽度 1280 / 1440 / 1920；不做移动端适配。
- 本机 dev server 只监听 IPv6：冒烟探测用 `http://localhost:5566`（127.0.0.1 会假拒）。
- 闸门命令一律 `set -o pipefail` 运行，提交前不接 `;`（管道会吞退出码）。
- `task-done` 只在提交之后运行。
- 不循环：首尾越界按键无反应（规格 §3.3）。
- `Space` / `PageDown` / `PageUp` 不绑定切换、不拦截（规格 §3.3）。

## Review Focus

1. **非法 id 直接访问 present URL**（分享/收藏旧 id）：应 `router.replace` 回详情页而不是白屏或错误页 → Task 2 的「非法 id」测试钉住。
2. **首尾越界按键**：`→` 在最后一个屏、`←` 在第一个屏 → 无反应、不循环、URL 不变 → Task 3 的边界测试钉住。
3. **全屏中的 Esc**：第一次 Esc 只退全屏（不退放映），其后 350ms 抑制窗口内的第二个 Esc 不触发任何退出；非全屏的 Esc 才退放映 → Task 4 的测试钉住。
4. **输入框聚焦时的按键**：目标为 `input`/`textarea`/`contenteditable` 时不劫持键盘 → Task 3 的守卫测试钉住。
5. **录屏纯净性**：放映 DOM 不得含站点 chrome（`app-header` / `bigscreen-control` / `trust-badge` / `bigscreen-overlay`）与任何加载 spinner → Task 2 的纯净契约测试 + Task 5 冒烟钉住。

---

### Task 1: 抽取共享工具（fit 本地偏好 + 屏组件解析工厂）

**Files:**
- Modify: `src/components/datav/fit.ts`（追加本地偏好读写）
- Modify: `src/config/bigscreenComponents.ts`（追加异步组件解析工厂）
- Modify: `src/views/bigscreen/BigScreenDetailPage.vue`（改用两者，删除本地副本）
- Test: `src/components/datav/__tests__/fit.test.ts`（追加用例）

**Interfaces:**
- Produces: `readStoredFitMode(): BigScreenFitMode`、`persistFitMode(mode: BigScreenFitMode): void`（fit.ts）；`getBigscreenAsyncComponent(id: string, style: 'chrome' | 'bare' = 'chrome'): Component | null`（bigscreenComponents.ts）。Task 2/3/4 的放映页与 Task 5 的详情页按钮都消费它们。

- [ ] **Step 1: 在 fit.test.ts 追加失败测试**

```ts
import { BIGSCREEN_FIT_STORAGE_KEY, persistFitMode, readStoredFitMode } from '../fit'

describe('fit 本地偏好', () => {
  it('读到的值来自 localStorage，坏值回退 contain', () => {
    localStorage.setItem(BIGSCREEN_FIT_STORAGE_KEY, 'cover')
    expect(readStoredFitMode()).toBe('cover')
    localStorage.setItem(BIGSCREEN_FIT_STORAGE_KEY, 'not-a-mode')
    expect(readStoredFitMode()).toBe('contain')
    localStorage.removeItem(BIGSCREEN_FIT_STORAGE_KEY)
    expect(readStoredFitMode()).toBe('contain')
  })

  it('persistFitMode 写入后可读回；localStorage 抛错时静默', () => {
    persistFitMode('width')
    expect(readStoredFitMode()).toBe('width')
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota')
    })
    expect(() => persistFitMode('height')).not.toThrow()
    vi.restoreAllMocks()
    localStorage.removeItem(BIGSCREEN_FIT_STORAGE_KEY)
  })
})
```

（`vi` 需在文件顶部 import；文件已有 import 则合并。）

- [ ] **Step 2: 跑测试确认失败**

Run: `pnpm vitest run src/components/datav/__tests__/fit.test.ts`
Expected: FAIL（`BIGSCREEN_FIT_STORAGE_KEY` 未导出）

- [ ] **Step 3: 实现 fit.ts 追加**

```ts
/** 本地偏好存储键；详情页与放映页共用同一份偏好。 */
export const BIGSCREEN_FIT_STORAGE_KEY = 'bigscreen-fit-mode'

/** 读本地偏好；隐私模式或坏值回退 contain。 */
export function readStoredFitMode(): BigScreenFitMode {
  try {
    const saved = localStorage.getItem(BIGSCREEN_FIT_STORAGE_KEY)
    return BIGSCREEN_FIT_MODES.includes(saved as BigScreenFitMode)
      ? (saved as BigScreenFitMode)
      : 'contain'
  } catch {
    return 'contain'
  }
}

/** 写本地偏好；隐私模式下 localStorage 可能不可写，静默失败不阻断放映。 */
export function persistFitMode(mode: BigScreenFitMode): void {
  try {
    localStorage.setItem(BIGSCREEN_FIT_STORAGE_KEY, mode)
  } catch {
    // ignore
  }
}
```

- [ ] **Step 4: bigscreenComponents.ts 追加解析工厂**

文件顶部补 import（保留既有导出不动）：

```ts
import { defineAsyncComponent, type Component } from 'vue'
import BigScreenLoading from '@/views/bigscreen/components/BigScreenLoading.vue'
import BigScreenLoadError from '@/views/bigscreen/components/BigScreenLoadError.vue'
```

文件末尾追加：

```ts
const asyncCache = new Map<string, Component>()

/**
 * 屏组件的异步解析缓存（详情页与放映页共用，避免同一屏重复建包装组件）。
 * chrome：详情页形态，带加载壳 / 失败态与 15s 超时；
 * bare：放映页形态，纯净契约——加载期就是空（纯背景色），错误也交由详情页排查。
 * 未知 id 返回 null，由调用方决定展示什么。
 */
export function getBigscreenAsyncComponent(
  id: string,
  style: 'chrome' | 'bare' = 'chrome'
): Component | null {
  const loader = bigscreenComponentMap[id]
  if (!loader) return null
  const key = `${style}:${id}`
  let comp = asyncCache.get(key)
  if (!comp) {
    comp =
      style === 'chrome'
        ? defineAsyncComponent({
            loader,
            loadingComponent: BigScreenLoading,
            errorComponent: BigScreenLoadError,
            delay: 0,
            timeout: 15_000,
          })
        : defineAsyncComponent(loader)
    asyncCache.set(key, comp)
  }
  return comp
}
```

- [ ] **Step 5: BigScreenDetailPage.vue 改用共享工具**

删除本地 `asyncComponents` Map 与 `getAsyncComponent`（第 29-49 行一带）、本地 `FIT_STORAGE_KEY` / `readStoredFitMode` / `persistFitMode`（第 64-83 行一带）；imports 改为：

```ts
import { getBigscreenAsyncComponent } from '@/config/bigscreenComponents'
import {
  BIGSCREEN_FIT_KEY,
  BIGSCREEN_FIT_LABELS,
  BIGSCREEN_FIT_MODES,
  parseBigScreenFitMode,
  persistFitMode,
  readStoredFitMode,
  toBigScreenFitQuery,
  type BigScreenFitMode,
} from '@/components/datav/fit'
```

调用点替换：`getAsyncComponent(screenId.value)` → `getBigscreenAsyncComponent(screenId.value, 'chrome')`；`readStoredFitMode()` / `persistFitMode(...)` 调用保持不变（名字相同，来源变了）。`currentScreenComponent` 变为：

```ts
const currentScreenComponent = computed(() => {
  if (!isValidScreen.value) return null
  return getBigscreenAsyncComponent(screenId.value, 'chrome')
})
```

- [ ] **Step 6: 跑测试与类型确认**

Run: `set -o pipefail && pnpm typecheck && pnpm vitest run src/components/datav/__tests__/fit.test.ts src/views/bigscreen/__tests__/ src/config/__tests__/bigscreenComponents.test.ts && pnpm test`
Expected: 全 PASS（fit 新用例 2 条通过；bigscreenComponents 双真源一致性、大屏既有测试不回归）

- [ ] **Step 7: Commit**

```bash
git add src/components/datav/fit.ts src/components/datav/__tests__/fit.test.ts src/config/bigscreenComponents.ts src/views/bigscreen/BigScreenDetailPage.vue
git commit -m "refactor(bigscreen): fit 偏好与屏组件解析抽为共享工具"
```

---

### Task 2: 放映路由 + 放映页骨架（纯净契约 / fit / 非法 id）

**Files:**
- Create: `src/views/bigscreen/BigScreenPresentPage.vue`
- Modify: `src/router/routes.ts`（bigscreen 详情记录之后插入一条）
- Test: `src/views/bigscreen/__tests__/BigScreenPresentPage.test.ts`（新建）

**Interfaces:**
- Consumes: Task 1 的 `readStoredFitMode` / `persistFitMode` / `getBigscreenAsyncComponent(id, 'bare')`。
- Produces: 路由名 `BigScreenPresent`（Task 3/4/5 的导航与冒烟用它）；页面键盘入口 `handleKeydown`（Task 3 扩展）。

- [ ] **Step 1: 路由记录（先加路由，测试才有真实路由表可用）**

`routes.ts` 的 BigScreenDetail 记录之后插入：

```ts
  {
    path: '/bigscreen/:id/present',
    name: 'BigScreenPresent',
    component: () => import('@/views/bigscreen/BigScreenPresentPage.vue'),
    meta: { title: '大屏放映', hideHeader: true },
  },
```

（页面从 `route.params.id` 读 id，与详情页同模式，不需要 props。）

- [ ] **Step 2: 写放映页骨架的失败测试**

新建 `src/views/bigscreen/__tests__/BigScreenPresentPage.test.ts`：

```ts
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createMemoryHistory, createRouter, type Router } from 'vue-router'
import { routes } from '@/router/routes'
import { bigscreenList } from '@/config/bigscreenData'

// 屏组件全部替换为轻量 stub：放映页只负责"解析 + 渲染"，屏内部行为不归它管
vi.mock('@/config/bigscreenComponents', () => {
  const makeLoader = (id: string) => async () => ({
    template: `<div class="screen-stub" data-screen="${id}" />`,
  })
  return {
    bigscreenComponentMap: new Proxy(
      {},
      { get: (_target, id: string) => makeLoader(String(id)) }
    ),
    getBigscreenAsyncComponent: (id: string) => {
      if (!id) return null
      const { defineAsyncComponent } = require('vue') as typeof import('vue')
      return defineAsyncComponent(makeLoader(id))
    },
  }
})

async function mountPresent(path: string): Promise<{ wrapper: any; router: Router }> {
  const router = createRouter({ history: createMemoryHistory(), routes })
  await router.push(path)
  await router.isReady()
  const wrapper = mount(BigScreenPresentPage, { global: { plugins: [router] } })
  await flushPromises()
  return { wrapper, router }
}

import BigScreenPresentPage from '../BigScreenPresentPage.vue'

const FIRST_ID = bigscreenList[0]!.id

beforeEach(() => {
  localStorage.removeItem('bigscreen-fit-mode')
})

describe('大屏放映页骨架', () => {
  it('纯净契约：DOM 只有屏组件本体，无站点 chrome', async () => {
    const { wrapper } = await mountPresent(`/bigscreen/${FIRST_ID}/present`)
    expect(wrapper.find('.screen-stub').exists(), '屏组件应渲染').toBe(true)
    const html = wrapper.html()
    for (const forbidden of ['app-header', 'bigscreen-control', 'bigscreen-overlay', 'trust-badge', 'spinner']) {
      expect(html.includes(forbidden), `放映 DOM 不应含 ${forbidden}`).toBe(false)
    }
  })

  it('fit：URL 参数优先并写入本地偏好', async () => {
    await mountPresent(`/bigscreen/${FIRST_ID}/present?fit=cover`)
    expect(localStorage.getItem('bigscreen-fit-mode')).toBe('cover')
    localStorage.removeItem('bigscreen-fit-mode')
  })

  it('非法 id：replace 回详情路由（由详情页展示未找到态）', async () => {
    const { router } = await mountPresent('/bigscreen/not-exist-xyz/present')
    await flushPromises()
    expect(router.currentRoute.value.name).toBe('BigScreenDetail')
    expect(router.currentRoute.value.params.id).toBe('not-exist-xyz')
  })

  it('document.title 带屏名与放映标记', async () => {
    await mountPresent(`/bigscreen/${FIRST_ID}/present`)
    expect(document.title).toBe(`${bigscreenList[0]!.title} · 放映 - DevCanvas Dataviz`)
  })
})
```

注意：`import BigScreenPresentPage` 放在 `vi.mock` 之后（vitest 会提升，但保持可读顺序）；`require('vue')` 在 ESM mock 工厂里用 `vi.mock` 的模块上下文可用，若报错则改为在工厂顶部 `import { defineAsyncComponent } from 'vue'`。

- [ ] **Step 3: 跑测试确认失败**

Run: `pnpm vitest run src/views/bigscreen/__tests__/BigScreenPresentPage.test.ts`
Expected: FAIL（`BigScreenPresentPage.vue` 不存在，路由解析失败）

- [ ] **Step 4: 实现放映页骨架**

`src/views/bigscreen/BigScreenPresentPage.vue`：

```vue
<script setup lang="ts">
/**
 * BigScreenPresentPage - 大屏单屏放映：绝对纯净，纯键盘操作。
 *
 * 纯净契约（规格 §3.2）：DOM 只有屏组件本体与按需速查浮层；
 * 无站点 chrome、无加载 spinner、无错误 UI；非法 id 直接回详情页。
 * 键盘绑定见规格 §3.3；全屏状态机见 §3.4。
 */
import { computed, onMounted, onUnmounted, provide, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { bigscreenList } from '@/config/bigscreenData'
import { getBigscreenAsyncComponent } from '@/config/bigscreenComponents'
import {
  BIGSCREEN_FIT_KEY,
  parseBigScreenFitMode,
  persistFitMode,
  readStoredFitMode,
  toBigScreenFitQuery,
  type BigScreenFitMode,
} from '@/components/datav/fit'

defineOptions({ name: 'BigScreenPresentPage' })

const route = useRoute()
const router = useRouter()

const screenId = computed(() => route.params.id as string)
const currentScreen = computed(() => bigscreenList.find((s) => s.id === screenId.value))
const screenIndex = computed(() => bigscreenList.findIndex((s) => s.id === screenId.value))

// 非法 id：放映页不渲染错误 UI，直接交回详情页（它有现成的未找到态）
watch(
  screenIndex,
  (index) => {
    if (index >= 0) return
    const queryFit = toBigScreenFitQuery(readStoredFitMode())
    void router.replace({
      name: 'BigScreenDetail',
      params: { id: screenId.value },
      query: queryFit ? { fit: queryFit } : {},
    })
  },
  { immediate: true }
)

// fit：URL 优先、本地偏好兜底（与详情页同一套工具），放映中无切换 UI
const initialQueryFitMode = parseBigScreenFitMode(route.query.fit)
const fitMode = ref<BigScreenFitMode>(initialQueryFitMode ?? readStoredFitMode())
if (initialQueryFitMode) persistFitMode(initialQueryFitMode)
provide(BIGSCREEN_FIT_KEY, fitMode)

watch(
  () => route.query.fit,
  (value) => {
    const next = parseBigScreenFitMode(value)
    if (!next || next === fitMode.value) return
    fitMode.value = next
    persistFitMode(next)
  }
)

// 屏组件：bare 形态（无加载壳 / 错误 UI，加载期就是纯背景色）
const screenComponent = computed(() =>
  screenIndex.value >= 0 ? getBigscreenAsyncComponent(screenId.value, 'bare') : null
)

// 标题：录屏软件的窗口标题栏也会带上
watch(
  screenId,
  () => {
    document.title = currentScreen.value
      ? `${currentScreen.value.title} · 放映 - DevCanvas Dataviz`
      : '大屏放映 - DevCanvas Dataviz'
  },
  { immediate: true }
)

// ── 全屏（Task 4 扩展）与键盘（Task 3 扩展）占位，本任务先挂空实现 ──
async function requestFullscreenOnEntry() {
  try {
    await document.documentElement.requestFullscreen()
  } catch {
    // 浏览器拒绝（无手势 / 策略）：静默降级为普通标签放映
  }
}

onMounted(() => {
  void requestFullscreenOnEntry()
})

onUnmounted(() => {
  try {
    if (document.fullscreenElement) void document.exitFullscreen()
  } catch {
    // ignore
  }
})
</script>

<template>
  <div
    class="bigscreen-present"
    :data-layout="currentScreen?.layout === 'report' ? 'report' : 'screen'"
  >
    <component :is="screenComponent" v-if="screenComponent" />
  </div>
</template>

<style scoped>
/* 放映画布：纯背景色，无任何站点 chrome。report 屏靠文档流自然滚动，
   min-height 保证长报表可向下延伸；16:9 屏自带 1920×1080 缩放画布。 */
.bigscreen-present {
  min-height: 100vh;
  background: rgb(var(--color-background-rgb));
}
</style>
```

- [ ] **Step 5: 跑测试确认通过**

Run: `set -o pipefail && pnpm typecheck && pnpm vitest run src/views/bigscreen/__tests__/BigScreenPresentPage.test.ts`
Expected: PASS（4 条用例）

- [ ] **Step 6: 全量回归**

Run: `set -o pipefail && pnpm test && pnpm lint`
Expected: 全 PASS / 0 errors

- [ ] **Step 7: Commit**

```bash
git add src/views/bigscreen/BigScreenPresentPage.vue src/views/bigscreen/__tests__/BigScreenPresentPage.test.ts src/router/routes.ts
git commit -m "feat(bigscreen): 放映路由与纯净页面骨架"
```

---

### Task 3: 键盘状态机（切换 / 边界 / 速查浮层）

**Files:**
- Modify: `src/views/bigscreen/BigScreenPresentPage.vue`
- Test: `src/views/bigscreen/__tests__/BigScreenPresentPage.test.ts`（追加 describe）

**Interfaces:**
- Consumes: Task 2 的页面骨架与路由 `BigScreenPresent`。
- Produces: `goNext` / `goPrev`（越界 no-op）、`cheatVisible` 浮层状态——Task 5 冒烟依赖「ArrowRight 切换、Esc 退出」的外显行为。

- [ ] **Step 1: 追加失败测试**

在 `BigScreenPresentPage.test.ts` 追加（`fireKey` 助手放到 describe 内或文件顶部）：

```ts
const KEY_IDS = bigscreenList.map((s) => s.id)

function fireKey(wrapper: any, key: string) {
  document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
  return flushPromises()
}

describe('键盘状态机', () => {
  it('→ 下一个、← 上一个，路由随屏切换且保留 fit', async () => {
    const { wrapper, router } = await mountPresent(`/bigscreen/${KEY_IDS[1]}/present?fit=cover`)
    await fireKey(wrapper, 'ArrowRight')
    expect(router.currentRoute.value.params.id).toBe(KEY_IDS[2])
    expect(router.currentRoute.value.query.fit).toBe('cover')
    await fireKey(wrapper, 'ArrowLeft')
    expect(router.currentRoute.value.params.id).toBe(KEY_IDS[1])
  })

  it('不循环：首屏 ← 无反应、末屏 → 无反应', async () => {
    const first = await mountPresent(`/bigscreen/${KEY_IDS[0]}/present`)
    await fireKey(first.wrapper, 'ArrowLeft')
    expect(first.router.currentRoute.value.params.id).toBe(KEY_IDS[0])

    const last = await mountPresent(`/bigscreen/${KEY_IDS.at(-1)}/present`)
    await fireKey(last.wrapper, 'ArrowRight')
    expect(last.router.currentRoute.value.params.id).toBe(KEY_IDS.at(-1))
  })

  it('Space / PageDown / PageUp 不绑定切换（留给 report 屏滚动）', async () => {
    const { wrapper, router } = await mountPresent(`/bigscreen/${KEY_IDS[1]}/present`)
    for (const key of [' ', 'PageDown', 'PageUp']) {
      await fireKey(wrapper, key)
      expect(router.currentRoute.value.params.id, `按键 ${key} 不应切屏`).toBe(KEY_IDS[1])
    }
  })

  it('Esc 退出放映回详情页（携带 fit）', async () => {
    const { wrapper, router } = await mountPresent(`/bigscreen/${KEY_IDS[1]}/present?fit=cover`)
    await fireKey(wrapper, 'Escape')
    expect(router.currentRoute.value.name).toBe('BigScreenDetail')
    expect(router.currentRoute.value.params.id).toBe(KEY_IDS[1])
    expect(router.currentRoute.value.query.fit).toBe('cover')
  })

  it('? 显示速查浮层；任意其它按键收起且该按键不再生效', async () => {
    const { wrapper, router } = await mountPresent(`/bigscreen/${KEY_IDS[1]}/present`)
    await fireKey(wrapper, '?')
    expect(wrapper.find('.present-cheat').exists()).toBe(true)
    await fireKey(wrapper, 'ArrowRight')
    expect(wrapper.find('.present-cheat').exists()).toBe(false)
    // 被速查收起的这次按键不生效
    expect(router.currentRoute.value.params.id).toBe(KEY_IDS[1])
    await flushPromises()
    vi.useFakeTimers()
    await fireKey(wrapper, '?')
    wrapper.vm.$nextTick()
    vi.advanceTimersByTime(5000)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.present-cheat').exists()).toBe(false)
    vi.useRealTimers()
  })

  it('输入框聚焦时不劫持键盘', async () => {
    const { wrapper, router } = await mountPresent(`/bigscreen/${KEY_IDS[1]}/present`)
    const input = document.createElement('input')
    document.body.appendChild(input)
    input.focus()
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    await flushPromises()
    expect(router.currentRoute.value.params.id).toBe(KEY_IDS[1])
    input.remove()
  })
})
```

- [ ] **Step 2: 跑测试确认失败**

Run: `pnpm vitest run src/views/bigscreen/__tests__/BigScreenPresentPage.test.ts`
Expected: 新增 5 条 FAIL（无键盘处理）、Task 2 的 4 条仍 PASS

- [ ] **Step 3: 实现键盘处理**

在 `BigScreenPresentPage.vue` script 追加（`?` 浮层的模板与样式见 Step 5）：

```ts
// ── 键盘状态机（规格 §3.3）──
const CHEAT_HIDE_DELAY = 5000
const cheatVisible = ref(false)
let cheatTimer: number | null = null

function showCheat() {
  cheatVisible.value = true
  if (cheatTimer) window.clearTimeout(cheatTimer)
  cheatTimer = window.setTimeout(() => {
    cheatVisible.value = false
    cheatTimer = null
  }, CHEAT_HIDE_DELAY)
}

function hideCheat() {
  cheatVisible.value = false
  if (cheatTimer) {
    window.clearTimeout(cheatTimer)
    cheatTimer = null
  }
}

function navigateTo(index: number) {
  const target = bigscreenList[index]
  if (!target) return
  const queryFit = toBigScreenFitQuery(fitMode.value)
  void router.push({
    name: 'BigScreenPresent',
    params: { id: target.id },
    query: queryFit ? { fit: queryFit } : {},
  })
}

function goNext() {
  const index = screenIndex.value
  if (index >= 0 && index < bigscreenList.length - 1) navigateTo(index + 1)
}

function goPrev() {
  const index = screenIndex.value
  if (index > 0) navigateTo(index - 1)
}

async function exitToDetail() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
  } catch {
    // 已退出全屏时可能 reject，忽略
  }
  const queryFit = toBigScreenFitQuery(fitMode.value)
  await router.push({
    name: 'BigScreenDetail',
    params: { id: screenId.value },
    query: queryFit ? { fit: queryFit } : {},
  })
}

// 全屏中的第一次 Esc 只退全屏；浏览器原生退出也发 Esc，用抑制窗口防重复
let ignoreEscUntil = 0

async function handleKeydown(event: KeyboardEvent) {
  const target = event.target as HTMLElement | null
  if (
    target &&
    (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
  ) {
    return
  }

  if (event.key === '?') {
    event.preventDefault()
    if (cheatVisible.value) hideCheat()
    else showCheat()
    return
  }
  // 速查可见时，任意其它按键先收起（录屏前按一下即净屏），本次按键不再生效
  if (cheatVisible.value) {
    hideCheat()
    return
  }

  if (event.key === 'ArrowRight') {
    event.preventDefault()
    goNext()
    return
  }
  if (event.key === 'ArrowLeft') {
    event.preventDefault()
    goPrev()
    return
  }
  if (event.key === 'f' || event.key === 'F') {
    event.preventDefault()
    await toggleFullscreen()
    return
  }
  if (event.key === 'Escape') {
    if (document.fullscreenElement) {
      event.preventDefault()
      try {
        await document.exitFullscreen()
      } catch {
        // 已退出全屏时可能 reject
      }
      ignoreEscUntil = Date.now() + 350
      return
    }
    if (Date.now() < ignoreEscUntil) return
    event.preventDefault()
    await exitToDetail()
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
  void requestFullscreenOnEntry()
})
```

（`toggleFullscreen` 在 Task 4 定义；本任务先放同款空实现占位：

```ts
async function toggleFullscreen() {
  // Task 4 实现
}
```

并把 `onMounted` 里的 `requestFullscreenOnEntry()` 保留。）

`onUnmounted` 追加 `window.removeEventListener('keydown', handleKeydown)` 与 `if (cheatTimer) window.clearTimeout(cheatTimer)`。

- [ ] **Step 4: 模板与样式追加速查浮层**

```vue
    <Transition name="present-cheat">
      <div v-if="cheatVisible" class="present-cheat" role="dialog" aria-label="放映快捷键">
        <p class="present-cheat__title">放映快捷键</p>
        <ul class="present-cheat__list">
          <li><kbd>→</kbd> 下一个</li>
          <li><kbd>←</kbd> 上一个</li>
          <li><kbd>F</kbd> 全屏</li>
          <li><kbd>Esc</kbd> 退出放映</li>
          <li><kbd>?</kbd> 本速查（任意键收起）</li>
        </ul>
      </div>
    </Transition>
```

```css
/* 速查浮层：唯一的信息载体，按需出现、自动消失；不按 ? 时画面 100% 干净 */
.present-cheat {
  position: fixed;
  left: 50%;
  bottom: 10vh;
  transform: translateX(-50%);
  z-index: 1100;
  padding: 14px 18px;
  border: 1px solid rgb(var(--color-border-glass-rgb) / 0.25);
  border-radius: var(--radius-lg);
  background: rgb(var(--color-surface-rgb) / 0.96);
  box-shadow: 0 12px 32px rgb(var(--color-shadow-rgb) / 0.24);
}

.present-cheat__title {
  margin: 0 0 8px;
  font-size: 0.78rem;
  font-weight: 600;
  color: rgb(var(--color-text-rgb));
}

.present-cheat__list {
  display: grid;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
  font-size: 0.72rem;
  color: rgb(var(--color-text-secondary-rgb));
}

.present-cheat__list kbd {
  display: inline-block;
  min-width: 20px;
  margin-right: 8px;
  padding: 1px 5px;
  border: 1px solid rgb(var(--color-border-glass-rgb) / 0.4);
  border-radius: 5px;
  font-family: var(--font-mono);
  font-size: 0.68rem;
  text-align: center;
}

.present-cheat-enter-active,
.present-cheat-leave-active {
  transition:
    opacity 0.18s ease,
    transform 0.18s ease;
}

.present-cheat-enter-from,
.present-cheat-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(6px);
}
```

注意：浮层用 `Transition` 是安全的——它由键盘 / 定时器驱动，不依赖 rAF 的持续帧（IAB rAF 冻结陷阱只影响"关不掉"的判断，Playwright 验收不受影响）。

- [ ] **Step 5: 跑测试确认通过**

Run: `set -o pipefail && pnpm vitest run src/views/bigscreen/__tests__/BigScreenPresentPage.test.ts`
Expected: 全 PASS（骨架 4 + 键盘 5）

- [ ] **Step 6: Commit**

```bash
git add src/views/bigscreen/BigScreenPresentPage.vue src/views/bigscreen/__tests__/BigScreenPresentPage.test.ts
git commit -m "feat(bigscreen): 放映键盘状态机与按需速查浮层"
```

---

### Task 4: 全屏集成（进入请求 / F 切换 / Esc 分层）

**Files:**
- Modify: `src/views/bigscreen/BigScreenPresentPage.vue`
- Test: `src/views/bigscreen/__tests__/BigScreenPresentPage.test.ts`（追加 describe）

**Interfaces:**
- Consumes: Task 3 的 `handleKeydown` 骨架（F/Esc 分支已留好）与 `toggleFullscreen` 占位。
- Produces: 完整全屏状态机——Task 5 冒烟在真实浏览器验证 requestFullscreen 的手势链。

- [ ] **Step 1: 追加失败测试**

```ts
// Fullscreen API 在 happy-dom 下按需伪造；用完恢复
function mockFullscreen() {
  let current: Element | null = null
  Object.defineProperty(document, 'fullscreenElement', {
    configurable: true,
    get: () => current,
  })
  document.documentElement.requestFullscreen = vi.fn(async () => {
    current = document.documentElement
  }) as typeof document.documentElement.requestFullscreen
  document.exitFullscreen = vi.fn(async () => {
    current = null
  }) as typeof document.exitFullscreen
  return {
    restore: () => {
      current = null
      // @ts-expect-error 测试后清理自定义 getter
      delete document.fullscreenElement
      vi.restoreAllMocks()
    },
  }
}

describe('全屏状态机', () => {
  it('进入放映即请求全屏（借入口点击留下的手势）', async () => {
    const fs = mockFullscreen()
    const reqSpy = vi.spyOn(document.documentElement, 'requestFullscreen')
    await mountPresent(`/bigscreen/${KEY_IDS[1]}/present`)
    expect(reqSpy).toHaveBeenCalledTimes(1)
    fs.restore()
  })

  it('请求被拒绝时静默降级，不报错', async () => {
    Object.defineProperty(document, 'fullscreenElement', {
      configurable: true,
      get: () => null,
    })
    document.documentElement.requestFullscreen = vi.fn(async () => {
      throw new Error('NotAllowedError')
    }) as typeof document.documentElement.requestFullscreen
    const { wrapper } = await mountPresent(`/bigscreen/${KEY_IDS[1]}/present`)
    await flushPromises()
    expect(wrapper.find('.screen-stub').exists()).toBe(true)
    vi.restoreAllMocks()
    // @ts-expect-error 清理
    delete document.fullscreenElement
  })

  it('F 切换全屏；全屏中第一次 Esc 只退全屏；抑制窗口后的 Esc 退放映', async () => {
    const fs = mockFullscreen()
    const { wrapper, router } = await mountPresent(`/bigscreen/${KEY_IDS[1]}/present`)
    await fireKey(wrapper, 'f')
    expect(document.exitFullscreen).not.toHaveBeenCalled()
    expect(document.documentElement.requestFullscreen).toHaveBeenCalledTimes(2) // 入口 1 次 + F 1 次

    // 伪造已处于全屏：直接改 mock 内部状态——再触发一次 requestFullscreen 后 fullscreenElement 非空
    // （上面的 F 已把 current 指向 documentElement）
    await fireKey(wrapper, 'Escape')
    expect(document.exitFullscreen).toHaveBeenCalledTimes(1)
    expect(router.currentRoute.value.name).toBe('BigScreenPresent')

    // 350ms 抑制窗口内：第二个 Esc 不触发退出
    await fireKey(wrapper, 'Escape')
    expect(router.currentRoute.value.name).toBe('BigScreenPresent')

    // 窗口过后：退放映
    await new Promise((r) => setTimeout(r, 400))
    await fireKey(wrapper, 'Escape')
    expect(router.currentRoute.value.name).toBe('BigScreenDetail')
    fs.restore()
  })

  it('退出放映时若仍全屏则一并退出', async () => {
    const fs = mockFullscreen()
    const { wrapper, router } = await mountPresent(`/bigscreen/${KEY_IDS[1]}/present`)
    // 直接进入全屏态（绕过键盘）
    await document.documentElement.requestFullscreen()
    await fireKey(wrapper, 'Escape')
    expect(router.currentRoute.value.name).toBe('BigScreenDetail')
    expect(document.exitFullscreen).toHaveBeenCalled()
    fs.restore()
  })
})
```

- [ ] **Step 2: 跑测试确认失败**

Run: `pnpm vitest run src/views/bigscreen/__tests__/BigScreenPresentPage.test.ts`
Expected: 全屏 describe 的用例 FAIL（Task 3 的占位 `toggleFullscreen` 未请求全屏）

- [ ] **Step 3: 实现 toggleFullscreen**

替换 Task 3 的占位：

```ts
async function toggleFullscreen() {
  try {
    if (!document.fullscreenElement) {
      await document.documentElement.requestFullscreen()
    } else {
      await document.exitFullscreen()
    }
  } catch {
    // 浏览器拒绝全屏（权限 / 策略）时保持原样
  }
}
```

（`requestFullscreenOnEntry`、Esc 分层、`ignoreEscUntil`、退出兜底均在 Task 2/3 已就位，本任务只填真正的切换函数。）

- [ ] **Step 4: 跑测试确认通过**

Run: `set -o pipefail && pnpm typecheck && pnpm vitest run src/views/bigscreen/__tests__/BigScreenPresentPage.test.ts`
Expected: 全 PASS（骨架 4 + 键盘 5 + 全屏 4）

- [ ] **Step 5: Commit**

```bash
git add src/views/bigscreen/BigScreenPresentPage.vue src/views/bigscreen/__tests__/BigScreenPresentPage.test.ts
git commit -m "feat(bigscreen): 放映全屏状态机"
```

---

### Task 5: 详情页「演示」入口 + 冒烟 + 收尾

**Files:**
- Modify: `src/views/bigscreen/BigScreenDetailPage.vue`（按钮组加「演示」）
- Test: `src/views/bigscreen/__tests__/BigScreenDetailPage.back.test.ts`（追加用例）
- Modify: `scripts/smoke.mjs`（追加放映路径检查）

**Interfaces:**
- Consumes: 路由 `BigScreenPresent`；`toBigScreenFitQuery(fitMode.value)`（详情页现有 import）。
- Produces: 无（收尾任务）。

- [ ] **Step 1: 追加详情页入口的失败测试**

在 `BigScreenDetailPage.back.test.ts` 追加（沿用该文件现有的挂载方式与 pushSpy）：

```ts
it('「演示」按钮跳转到放映路由并携带当前 fit', async () => {
  // 沿用该文件既有的 mount 助手挂到 /bigscreen/sales-analysis
  const { wrapper, router, pushSpy } = await mountDetail('/bigscreen/sales-analysis')
  const btn = wrapper.find('button.bigscreen-present')
  expect(btn.exists(), '详情页应有「演示」按钮').toBe(true)
  await btn.trigger('click')
  const target = pushSpy.mock.calls.at(-1)?.[0]
  expect(router.resolve(target!).name).toBe('BigScreenPresent')
  expect(router.resolve(target!).params.id).toBe('sales-analysis')
})
```

（若该文件的挂载助手不返回 pushSpy / 名称不同，按其现状适配——目的是断言点击后 push 目标为 `BigScreenPresent`。）

- [ ] **Step 2: 跑测试确认失败**

Run: `pnpm vitest run src/views/bigscreen/__tests__/BigScreenDetailPage.back.test.ts`
Expected: FAIL（按钮不存在）

- [ ] **Step 3: 详情页加按钮**

`BigScreenDetailPage.vue` 的 `.bigscreen-actions` 里、全屏按钮之后追加：

```html
          <button
            v-if="isValidScreen"
            class="bigscreen-control bigscreen-present"
            type="button"
            title="进入放映：纯净画面，→ 切换，Esc 退出；进入时会请求全屏"
            @click="startPresent"
          >
            <AppIcon icon="ms:slideshow" :size="15" />
            演示
          </button>
```

script 追加：

```ts
// 进入放映：携带当前 fit（放映页沿用同一适配偏好）；全屏请求由放映页
// onMounted 借本点击残留的用户手势发起
function startPresent() {
  const queryFit = toBigScreenFitQuery(fitMode.value)
  void router.push({
    name: 'BigScreenPresent',
    params: { id: screenId.value },
    query: queryFit ? { fit: queryFit } : {},
  })
}
```

- [ ] **Step 4: 跑测试确认通过**

Run: `pnpm vitest run src/views/bigscreen/__tests__/BigScreenDetailPage.back.test.ts`
Expected: PASS

- [ ] **Step 5: 冒烟追加放映路径**

`scripts/smoke.mjs` 的沉浸详情页检查块之后追加：

```js
// 大屏放映：纯净契约 + 键盘切换 + Esc 回详情（规格 §3.2/§3.3）
{
  await page.goto(BASE + '/bigscreen/sales-analysis/present', {
    waitUntil: 'networkidle',
    timeout: 60000,
  })
  if ((await page.locator('header').count()) > 0) failures.push('放映页仍渲染顶部导航')
  if ((await page.locator('.bigscreen-control').count()) > 0)
    failures.push('放映页仍渲染站点控制按钮')
  if ((await page.locator('.trust-badge').count()) > 0) failures.push('放映页仍渲染可信徽章')
  const urlBefore = page.url()
  await page.keyboard.press('ArrowRight')
  await page.waitForTimeout(1500)
  if (page.url() === urlBefore) failures.push('放映页 ArrowRight 未切换到大屏')
  await page.keyboard.press('Escape')
  await page.waitForTimeout(800)
  if (!/\/bigscreen\/[^/]+$/.test(page.url())) failures.push(`Esc 未回详情页: ${page.url()}`)
  console.log('大屏放映检查完成（纯净契约 / 键盘切换 / Esc 退出）')
}
```

（无头浏览器里 onMounted 的 requestFullscreen 无手势会静默拒绝——正好验证降级路径不报错。）

- [ ] **Step 6: 全量闸门（dev server 需在 localhost:5566 运行）**

Run: `set -o pipefail && pnpm typecheck && pnpm lint && pnpm test && pnpm test:smoke`
Expected: typecheck 0 / lint 0 errors / 全部测试 PASS / 冒烟全部通过（含放映检查行）

- [ ] **Step 7: 真实浏览器验收（一次性 Playwright 脚本，放 /tmp 下）**

检查点：1280 / 1440 / 1920 三档宽度无横向滚动；进入放映后按 `?` 浮层出现、按任意键消失；report 屏（`/bigscreen/mobile-sales-dashboard/present`）可滚动；全程 `pageerror` 为 0、无外链请求。

- [ ] **Step 8: Commit**

```bash
git add src/views/bigscreen/BigScreenDetailPage.vue src/views/bigscreen/__tests__/BigScreenDetailPage.back.test.ts scripts/smoke.mjs
git commit -m "feat(bigscreen): 详情页演示入口与放映冒烟"
```

- [ ] **Step 9: 台账与记忆**

`.superpowers/sdd/` 下为本特性建独立台账目录或并入现有 progress.md，记录每任务的裁决；更新项目状态记忆（演示模式已落地）。
