/**
 * 日期时间格式化工具
 */

const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

function pad(n: number): string {
  return n < 10 ? `0${n}` : `${n}`
}

/**
 * 格式化为 YYYY-MM-DD
 */
export function formatDate(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

/**
 * 格式化为 HH:mm:ss
 */
export function formatTime(date: Date = new Date()): string {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

/**
 * 格式化为 YYYY-MM-DD HH:mm:ss
 */
export function formatDateTime(date: Date = new Date()): string {
  return `${formatDate(date)} ${formatTime(date)}`
}

/**
 * 获取中文星期
 */
export function getWeekday(date: Date = new Date()): string {
  return weekdays[date.getDay()]
}

/**
 * 获取年份
 */
export function getYear(date: Date = new Date()): number {
  return date.getFullYear()
}
