export function debounce<T extends (...args: unknown[]) => void>(
  delay: number,
  callback: T
): (...args: Parameters<T>) => void {
  let task: ReturnType<typeof setTimeout> | null = null
  return function (this: ThisParameterType<T>, ...args: Parameters<T>) {
    if (task) {
      clearTimeout(task)
    }
    task = setTimeout(() => {
      callback.apply(this, args)
    }, delay)
  }
}
