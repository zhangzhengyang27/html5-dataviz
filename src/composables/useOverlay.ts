/**
 * 弹层通用行为：滚动锁 + 焦点陷阱。
 *
 * 这两个能力此前散落在 GlobalSearch / AppHeader / ChartLibraryPage / SourceCodeModal，
 * 各写一份 body.style.overflow 和 keydown，导致：
 *  - 同时打开两个弹层时，后关的那个把锁直接清空；
 *  - 打开后焦点留在触发按钮，Tab 可以走到背景页面；
 *  - 关闭后焦点丢失。
 *
 * 这里用模块级引用计数和统一的 trigger 记录收敛，组件只负责传 open。
 */
import { nextTick, onBeforeUnmount, onMounted, watch, type Ref } from 'vue'

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

// ─── 滚动锁 ────────────────────────────────────────────────────────────────
let lockCount = 0
let savedBodyOverflow = ''
let savedHtmlOverflow = ''

function acquireScrollLock(): void {
  if (lockCount === 0) {
    savedBodyOverflow = document.body.style.overflow
    savedHtmlOverflow = document.documentElement.style.overflow
  }
  lockCount++
  document.body.style.overflow = 'hidden'
  document.documentElement.style.overflow = 'hidden'
}

function releaseScrollLock(): void {
  if (lockCount === 0) return
  lockCount--
  if (lockCount > 0) return
  document.body.style.overflow = savedBodyOverflow
  document.documentElement.style.overflow = savedHtmlOverflow
}

/**
 * 引用计数滚动锁：同一时刻多个弹层打开也只锁一次，最后一个关闭才恢复。
 */
export function useScrollLock(active: Ref<boolean>): void {
  let held = false

  function update(value: boolean): void {
    if (value && !held) {
      held = true
      acquireScrollLock()
    } else if (!value && held) {
      held = false
      releaseScrollLock()
    }
  }

  watch(active, update, { immediate: true })
  onBeforeUnmount(() => update(false))
}

/**
 * 焦点陷阱：打开时记录 trigger 并把焦点移入 panel，Tab/Shift+Tab 在 panel 内循环，
 * 关闭时把焦点还给 trigger（trigger 已被卸载则忽略）。
 */
export function useFocusTrap(
  container: Ref<HTMLElement | null>,
  active: Ref<boolean>,
  initialFocus?: Ref<HTMLElement | null>
): void {
  let previous: HTMLElement | null = null
  let listening = false

  function getFocusable(): HTMLElement[] {
    const root = container.value
    if (!root) return []
    return Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter((el) => {
      // display:none / visibility:hidden 的元素不参与循环；transition 中的元素仍可聚焦
      return el.offsetParent !== null || el === document.activeElement
    })
  }

  function focusFirst(): void {
    const preferred = initialFocus?.value
    if (preferred) {
      preferred.focus()
      return
    }
    const focusable = getFocusable()
    if (focusable.length) {
      focusable[0]?.focus()
    } else {
      container.value?.focus()
    }
  }

  function onKeydown(event: KeyboardEvent): void {
    if (!active.value || event.key !== 'Tab') return
    const focusable = getFocusable()
    if (!focusable.length) {
      event.preventDefault()
      container.value?.focus()
      return
    }
    const first = focusable[0]!
    const last = focusable[focusable.length - 1]!
    const current = document.activeElement as HTMLElement | null

    if (!current || !container.value?.contains(current)) {
      event.preventDefault()
      first.focus()
      return
    }
    if (event.shiftKey && current === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && current === last) {
      event.preventDefault()
      first.focus()
    }
  }

  function activate(): void {
    previous = document.activeElement instanceof HTMLElement ? document.activeElement : null
    if (!listening) {
      // capture 阶段监听，避免页面内其它 keydown 先 stopPropagation 后漏掉 Tab
      document.addEventListener('keydown', onKeydown, true)
      listening = true
    }
    void nextTick(focusFirst)
  }

  function deactivate(): void {
    if (listening) {
      document.removeEventListener('keydown', onKeydown, true)
      listening = false
    }
    const target = previous
    previous = null
    if (target?.isConnected) target.focus()
  }

  watch(
    active,
    (value) => {
      if (value) activate()
      else deactivate()
    },
    { immediate: true }
  )

  // SourceCodeModal 等组件以 v-if + open=true 挂载：setup 时 panel 还没进 DOM，
  // 首次 nextTick 可能拿不到节点，挂载完成后再补一次初始聚焦。
  onMounted(() => {
    if (active.value) void nextTick(focusFirst)
  })

  onBeforeUnmount(() => {
    if (listening) document.removeEventListener('keydown', onKeydown, true)
    listening = false
    const target = previous
    previous = null
    if (target?.isConnected) target.focus()
  })
}
