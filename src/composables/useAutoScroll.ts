import { onBeforeUnmount, onMounted, type Ref } from 'vue'

interface UseAutoScrollOptions {
  /** 滚动容器（需 overflow:hidden，内容渲染两份以实现无缝循环） */
  container: Ref<HTMLElement | null>
  /** 每帧滚动像素数 */
  speed?: number
  direction?: 'up' | 'down'
}

/**
 * 连续 RAF 无缝滚动。
 *
 * 约定内容区渲染两份相同数据，滚到总高度一半时归零，从视觉上消除接缝。
 * 只改 scrollTop，不操作 transform；适合行高固定、需要持续匀速滚动的列表。
 */
export function useAutoScroll(options: UseAutoScrollOptions) {
  const { container, speed = 1, direction = 'down' } = options
  let rafId: number | null = null
  let scrollTop = 0
  let paused = false

  const tick = () => {
    const el = container.value
    if (el && !paused) {
      const half = el.scrollHeight / 2
      if (half > 0) {
        // 取模保证两个方向都能在边界无缝回到另一侧
        scrollTop =
          direction === 'down' ? (scrollTop + speed) % half : (scrollTop - speed + half) % half
        el.scrollTop = scrollTop
      }
    }
    rafId = requestAnimationFrame(tick)
  }

  const start = () => {
    if (rafId === null) rafId = requestAnimationFrame(tick)
  }

  const stop = () => {
    if (rafId !== null) {
      cancelAnimationFrame(rafId)
      rafId = null
    }
  }

  const pause = () => {
    paused = true
  }

  const resume = () => {
    paused = false
  }

  onMounted(start)
  onBeforeUnmount(stop)

  return { start, stop, pause, resume }
}
