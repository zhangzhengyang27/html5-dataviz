/**
 * 格式化数字，添加千位分隔符
 * @param v - 要格式化的数字
 * @returns 格式化后的字符串
 */
export function format(v: number | string): string {
  const reg = /\d{1,3}(?=(\d{3})+$)/g
  return `${v}`.replace(reg, '$&,')
}

/**
 * 格式化金额显示
 * @param value - 金额值
 * @param threshold - 转换为万的阈值，默认 10000
 * @returns 格式化后的金额字符串
 */
export function formatMoney(value: number | string, threshold = 10000): string {
  if (!value && value !== 0) return '0'
  const num = typeof value === 'string' ? parseFloat(value) : value
  if (Number.isNaN(num)) return '0'
  if (num >= threshold) {
    return `${(num / threshold).toFixed(1)}万`
  }
  return format(num)
}

/**
 * 格式化百分比
 * @param value - 数值
 * @param decimals - 小数位数，默认 1
 * @returns 格式化后的百分比字符串
 */
export function formatPercent(value: number | string | null | undefined, decimals = 1): string {
  if (value === null || value === undefined) return '0%'
  const num = typeof value === 'string' ? parseFloat(value) : value
  if (Number.isNaN(num)) return '0%'
  return `${num.toFixed(decimals)}%`
}

/**
 * 计算百分比
 * @param value - 当前值
 * @param total - 总值
 * @param decimals - 小数位数，默认 2
 * @returns 百分比字符串
 */
export function calculatePercent(value: number, total: number, decimals = 2): string {
  if (!total || total === 0) return '0%'
  const percent = (value / total) * 100
  return `${percent.toFixed(decimals)}%`
}

/**
 * 深拷贝对象或数组
 * @param source - 要拷贝的源对象或数组
 * @param deep - 是否深度拷贝（可选，默认 true）
 * @returns 拷贝后的新对象或数组
 */
export function deepClone<T>(source: T, deep = true): T {
  if (source === null || typeof source !== 'object') {
    return source
  }

  if (source instanceof Date) {
    return new Date(source.getTime()) as unknown as T
  }

  if (source instanceof RegExp) {
    return new RegExp(source) as unknown as T
  }

  if (Array.isArray(source)) {
    return (deep ? source.map((item) => deepClone(item, deep)) : [...source]) as unknown as T
  }

  const cloned = {} as Record<string, unknown>
  for (const key in source as Record<string, unknown>) {
    if (Object.prototype.hasOwnProperty.call(source, key)) {
      cloned[key] = deep
        ? deepClone((source as Record<string, unknown>)[key], deep)
        : (source as Record<string, unknown>)[key]
    }
  }
  return cloned as unknown as T
}

/**
 * 深度合并对象
 * @param target - 目标对象
 * @param source - 源对象
 * @returns 合并后的对象
 */
export function deepMerge<T, S>(target: T, source: S): T & S {
  if (!source || typeof source !== 'object') {
    return target as T & S
  }

  if (Array.isArray(target) && Array.isArray(source)) {
    // 数组合并：用源数组的值覆盖目标数组对应位置的值，保留目标数组的长度
    const result = [...target] as unknown[]
    source.forEach((item, index) => {
      if (item !== undefined && item !== null) {
        if (
          typeof item === 'object' &&
          !Array.isArray(item) &&
          target[index] &&
          typeof target[index] === 'object' &&
          !Array.isArray(target[index])
        ) {
          result[index] = deepMerge(
            target[index] as Record<string, unknown>,
            item as Record<string, unknown>
          )
        } else {
          result[index] = item
        }
      }
    })
    return result as unknown as T & S
  }

  if (Array.isArray(target) || Array.isArray(source)) {
    return source as unknown as T & S
  }

  const result = { ...target } as Record<string, unknown>

  for (const key in source as Record<string, unknown>) {
    if (Object.prototype.hasOwnProperty.call(source, key)) {
      const sourceValue = (source as Record<string, unknown>)[key]
      const targetValue = result[key]

      if (
        sourceValue &&
        typeof sourceValue === 'object' &&
        !Array.isArray(sourceValue) &&
        targetValue &&
        typeof targetValue === 'object' &&
        !Array.isArray(targetValue)
      ) {
        result[key] = deepMerge(
          targetValue as Record<string, unknown>,
          sourceValue as Record<string, unknown>
        )
      } else {
        result[key] = sourceValue
      }
    }
  }

  return result as unknown as T & S
}
