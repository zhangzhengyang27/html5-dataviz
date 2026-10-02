import { ref, onMounted, onUnmounted } from 'vue'
import { formatDate, formatTime, getWeekday } from '@/utils/date'

/**
 * 日期时间处理 Hook
 * 功能：提供实时日期、星期和时间显示，自动每秒更新
 */
export function useDateTime() {
  const date = ref('')
  const time = ref('')
  const week = ref('')

  let timer: ReturnType<typeof setInterval> | null = null

  function updateDateTime(): void {
    const now = new Date()
    date.value = formatDate(now)
    time.value = formatTime(now)
    week.value = getWeekday(now)
  }

  function start(): void {
    updateDateTime()
    timer = setInterval(updateDateTime, 1000)
  }

  function stop(): void {
    if (timer) {
      clearInterval(timer)
      timer = null
    }
  }

  onMounted(() => {
    start()
  })

  onUnmounted(() => {
    stop()
  })

  return {
    date,
    time,
    week,
  }
}
