import { onMounted, onUnmounted, ref } from 'vue'

/**
 * 3D 大屏的数据面板是按 1920×1080 排的，手机宽度下会被压成几像素高的图表，
 * 甚至留下 0×0 canvas。这里用统一的紧凑断点决定“是否挂载数据面板”，
 * 而不是只靠 CSS 隐藏：父级 display:none 时 ECharts 仍可能初始化失败。
 *
 * 边界：
 * - 只用于 3D 模板的“数据面板”取舍，不改变桌面端布局；
 * - 断点 1024px 覆盖竖屏手机和横屏手机，平板竖屏也会走紧凑态；
 * - 监听 change，旋转屏幕后能重新挂载/卸载。
 */
export function useCompactBigScreen(maxWidth = 1024) {
  const query =
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia(`(max-width: ${maxWidth}px)`)
      : null
  const isCompact = ref(query?.matches ?? false)

  const onChange = (event: MediaQueryListEvent) => {
    isCompact.value = event.matches
  }

  onMounted(() => {
    query?.addEventListener('change', onChange)
  })

  onUnmounted(() => {
    query?.removeEventListener('change', onChange)
  })

  return isCompact
}
