import { useIntervalFn } from '@vueuse/core'

/**
 * 大屏数据轮询更新 Composable
 * 基于 @vueuse/core 的 useIntervalFn，自动处理定时器生命周期
 */
export function useIntervalUpdate(
  callback: () => void,
  interval = 3000,
  immediate = true,
  immediateCallback = true
) {
  const { pause, resume, isActive } = useIntervalFn(callback, interval, {
    immediate,
    immediateCallback,
  })

  return {
    pause,
    resume,
    isActive,
  }
}
