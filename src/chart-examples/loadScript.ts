const cache = new Map<string, Promise<void>>()

// 加载 /echarts-data/lib/*.js 等运行时脚本，幂等（同一 src 只加载一次）。
// 注意：Vite 开发环境注入了 AMD 的 window.define，会导致 UMD 库（如 ecStat）
// 走 define.amd 分支而不挂载全局变量。这里临时屏蔽 window.define，强制 UMD
// 走浏览器全局分支（n.xxx = r()），加载完成后再恢复。
export function loadScript(src: string): Promise<void> {
  if (cache.has(src)) return cache.get(src)!

  const p = new Promise<void>((resolve, reject) => {
    const hadDefine = 'define' in window
    const prevDefine = (window as unknown as { define?: unknown }).define
    const s = document.createElement('script')
    s.src = src
    s.onload = () => {
      if (hadDefine) {
        ;(window as unknown as { define?: unknown }).define = prevDefine
      } else {
        try {
          delete (window as unknown as { define?: unknown }).define
        } catch {
          ;(window as unknown as { define?: unknown }).define = undefined
        }
      }
      resolve()
    }
    s.onerror = () => {
      if (hadDefine) {
        ;(window as unknown as { define?: unknown }).define = prevDefine
      }
      reject(new Error(`脚本加载失败: ${src}`))
    }
    // 临时屏蔽 AMD define，确保 UMD 库挂载全局变量
    ;(window as unknown as { define?: unknown }).define = undefined
    document.head.appendChild(s)
  })
  cache.set(src, p)
  return p
}
