type LogLevel = 'debug' | 'info' | 'warn' | 'error'

const LOG_LEVEL_PRIORITY: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
}

const isDev = import.meta.env.MODE === 'development'

let currentMinLevel: LogLevel =
  (import.meta.env.VITE_LOG_LEVEL as LogLevel | undefined) || (isDev ? 'debug' : 'error')

const shouldLog = (level: LogLevel): boolean =>
  LOG_LEVEL_PRIORITY[level] >= LOG_LEVEL_PRIORITY[currentMinLevel]

const formatMessage = (prefix: string, ...args: unknown[]): unknown[] => {
  const timestamp = new Date().toLocaleTimeString('zh-CN', { hour12: false })
  return [`[${timestamp}] [${prefix}]`, ...args]
}

export const logger = {
  setLevel(level: LogLevel) {
    currentMinLevel = level
  },

  debug(prefix: string, ...args: unknown[]) {
    if (!shouldLog('debug')) return
    console.debug(...formatMessage(prefix, ...args))
  },

  info(prefix: string, ...args: unknown[]) {
    if (!shouldLog('info')) return
    console.info(...formatMessage(prefix, ...args))
  },

  warn(prefix: string, ...args: unknown[]) {
    if (!shouldLog('warn')) return
    console.warn(...formatMessage(prefix, ...args))
  },

  error(prefix: string, ...args: unknown[]) {
    if (!shouldLog('error')) return
    console.error(...formatMessage(prefix, ...args))
  },
}
