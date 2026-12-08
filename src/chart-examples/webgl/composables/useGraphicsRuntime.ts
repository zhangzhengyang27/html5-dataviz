import { onUnmounted } from 'vue'

/**
 * 示例运行时：把图元生命周期（rAF / 定时器 / 全局监听 / WebGL 上下文 / 动态脚本）
 * 显式登记到当前示例实例，卸载时逐项释放。
 *
 * 与旧 useGraphicsCleanup 的差别：不再改写 window.requestAnimationFrame、
 * setTimeout、addEventListener、HTMLCanvasElement.prototype.getContext 等全局 API。
 * 全局 monkey patch 在多个示例并存时依赖 activeKey 记账，回调重入、第三方库内部
 * 调度都会把资源记到错误的实例；现在由示例主动调用 raf()/later()/listenWindow()/
 * getGL()/loadScript()，资源归属明确，也不影响页面其他代码。
 */

type TimerKind = 'timeout' | 'interval'

export interface GraphicsRuntime {
  /** 登记并启动一帧；回调里再创建的运行时资源仍属于当前实例 */
  raf: (cb: FrameRequestCallback) => number
  cancelRaf: (id: number) => void
  /** 替代 setTimeout，卸载时自动清除 */
  later: (fn: () => void, delay?: number) => number
  clearLater: (id: number) => void
  /** 替代 setInterval，卸载时自动清除 */
  every: (fn: () => void, delay?: number) => number
  clearEvery: (id: number) => void
  listenWindow: (type: string, fn: EventListener, opts?: AddEventListenerOptions | boolean) => void
  listenDocument: (type: string, fn: EventListener, opts?: AddEventListenerOptions | boolean) => void
  /** 取 WebGL 上下文并登记，卸载时通过 WEBGL_lose_context 释放 GPU 资源 */
  getGL: (canvas: HTMLCanvasElement, type?: 'webgl' | 'webgl2' | 'experimental-webgl', attrs?: WebGLContextAttributes) => any
  /** 登记第三方渲染器（OGL/three）自行创建的上下文，卸载时同样 loseContext */
  trackGL: (ctx: any) => void
  /** 加载 public 下的第三方脚本，卸载时移除自己插入的 <script> */
  loadScript: (src: string) => Promise<void>
  /** 执行示例初始化；未挂载/已卸载时直接跳过 */
  runInit: (fn: () => unknown | Promise<unknown>) => Promise<void>
  /** 当前实例是否仍在页面上（长循环用它判断退出） */
  isActive: () => boolean
  dispose: () => void
}

export function useGraphicsRuntime(gfxLoadedScripts: Array<{ remove?(): void }> = []): GraphicsRuntime {
  let active = true
  const rafIds = new Set<number>()
  const timers = new Map<number, TimerKind>()
  const listeners: Array<[EventTarget, string, EventListener, any]> = []
  const glContexts: any[] = []
  const scripts: HTMLScriptElement[] = []
  const orig = {
    raf: window.requestAnimationFrame.bind(window),
    cancelRaf: window.cancelAnimationFrame.bind(window),
    setTimeout: window.setTimeout.bind(window),
    setInterval: window.setInterval.bind(window),
    clearTimeout: window.clearTimeout.bind(window),
    clearInterval: window.clearInterval.bind(window),
  }

  function raf(cb: FrameRequestCallback): number {
    if (!active) return 0
    const id = orig.raf((time) => {
      rafIds.delete(id)
      if (active) cb(time)
    })
    rafIds.add(id)
    return id
  }

  function cancelRaf(id: number) {
    rafIds.delete(id)
    orig.cancelRaf(id)
  }

  function later(fn: () => void, delay = 0): number {
    if (!active) return 0
    const id = orig.setTimeout(() => {
      timers.delete(id)
      if (active) fn()
    }, delay)
    timers.set(id, 'timeout')
    return id
  }

  function clearLater(id: number) {
    timers.delete(id)
    orig.clearTimeout(id)
  }

  function every(fn: () => void, delay = 0): number {
    if (!active) return 0
    const id = orig.setInterval(() => {
      if (active) fn()
    }, delay)
    timers.set(id, 'interval')
    return id
  }

  function clearEvery(id: number) {
    timers.delete(id)
    orig.clearInterval(id)
  }

  function listen(target: EventTarget, type: string, fn: EventListener, opts?: AddEventListenerOptions | boolean) {
    if (!active) return
    target.addEventListener(type, fn, opts)
    listeners.push([target, type, fn, opts])
  }

  function listenWindow(type: string, fn: EventListener, opts?: AddEventListenerOptions | boolean) {
    listen(window, type, fn, opts)
  }

  function listenDocument(type: string, fn: EventListener, opts?: AddEventListenerOptions | boolean) {
    listen(document, type, fn, opts)
  }

  function getGL(canvas: HTMLCanvasElement, type: 'webgl' | 'webgl2' | 'experimental-webgl' = 'webgl', attrs?: WebGLContextAttributes) {
    const ctx = canvas.getContext(type, attrs)
    if (ctx && active) glContexts.push(ctx)
    return ctx
  }

  function trackGL(ctx: any) {
    if (!ctx) return
    if (active) glContexts.push(ctx)
    else {
      try { ctx.getExtension?.('WEBGL_lose_context')?.loseContext() } catch { /* ignore */ }
    }
  }

  function loadScript(src: string): Promise<void> {
    if (!active) return Promise.resolve()
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${CSS.escape(src)}"]`)
    if (existing) return Promise.resolve()
    return new Promise((resolve, reject) => {
      const s = document.createElement('script')
      s.src = src
      s.onload = () => resolve()
      s.onerror = () => {
        s.remove()
        reject(new Error(`脚本加载失败: ${src}`))
      }
      document.head.appendChild(s)
      scripts.push(s)
    })
  }

  function runInit(fn: () => unknown | Promise<unknown>): Promise<void> {
    if (!active) return Promise.resolve()
    return Promise.resolve(fn()).then(() => undefined)
  }

  function isActive() {
    return active
  }

  function dispose() {
    if (!active) return
    active = false

    rafIds.forEach((id) => {
      try { orig.cancelRaf(id) } catch { /* 上下文销毁后取消可能抛错 */ }
    })
    rafIds.clear()

    timers.forEach((kind, id) => {
      try {
        if (kind === 'timeout') orig.clearTimeout(id)
        else orig.clearInterval(id)
      } catch { /* ignore */ }
    })
    timers.clear()

    listeners.forEach(([target, type, fn, opts]) => {
      try { target.removeEventListener(type, fn, opts) } catch { /* ignore */ }
    })
    listeners.length = 0

    glContexts.forEach((ctx) => {
      try { ctx.getExtension('WEBGL_lose_context')?.loseContext() } catch { /* ignore */ }
    })
    glContexts.length = 0

    scripts.forEach((s) => {
      try { s.remove() } catch { /* ignore */ }
    })
    scripts.length = 0

    gfxLoadedScripts.forEach((s) => {
      try { s.remove?.() } catch { /* ignore */ }
    })
  }

  onUnmounted(dispose)

  return {
    raf,
    cancelRaf,
    later,
    clearLater,
    every,
    clearEvery,
    listenWindow,
    listenDocument,
    getGL,
    trackGL,
    loadScript,
    runInit,
    isActive,
    dispose,
  }
}
