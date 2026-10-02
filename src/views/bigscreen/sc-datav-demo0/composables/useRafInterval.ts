import { ref, onUnmounted } from 'vue'

export function useRafInterval(callback: () => void, delay: number, immediate = false) {
  const rafId = ref<number | null>(null)
  const savedCallback = ref(callback)

  savedCallback.value = callback

  const start = () => {
    if (delay <= 0) return

    let lastTime = performance.now()

    if (immediate) {
      savedCallback.value()
      lastTime = performance.now()
    }

    const tick = (currentTime: number) => {
      let delta = currentTime - lastTime

      while (delta >= delay) {
        savedCallback.value()
        delta -= delay
        lastTime += delay
      }

      rafId.value = requestAnimationFrame(tick)
    }

    rafId.value = requestAnimationFrame(tick)
  }

  const stop = () => {
    if (rafId.value) {
      cancelAnimationFrame(rafId.value)
      rafId.value = null
    }
  }

  start()

  onUnmounted(() => {
    stop()
  })

  return { start, stop }
}
