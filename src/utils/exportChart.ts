/**
 * 示例截图（PNG）。
 *
 * 三个库（three / webgl / cesium）都是直接读画布。WebGL 画布默认不保留绘图缓冲，
 * 点击时直接 toDataURL 可能拿到空白图，所以等下一帧渲染完再读；
 * 拿到空白图时如实返回失败原因，不能假装导出成功。
 */

export type ExportResult =
  | { ok: true; filename: string }
  | { ok: false; reason: string }

export interface ExportOptions {
  library: string
  id: string
  /** 2x 适合公众号/文档，4x 会显著增加体积与导出时间 */
  pixelRatio?: number
}

export function exportTimestamp(date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(
    date.getHours()
  )}${pad(date.getMinutes())}`
}

export function exportFilename(options: ExportOptions, extension: string): string {
  const safe = (value: string) => value.replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '')
  return `${safe(options.library)}-${safe(options.id)}-${exportTimestamp()}.${extension}`
}

export function downloadDataUrl(dataUrl: string, filename: string): void {
  const link = document.createElement('a')
  link.href = dataUrl
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

export function findCanvas(stage: HTMLElement | null): HTMLCanvasElement | null {
  if (!stage) return null
  return stage.querySelector('canvas') as HTMLCanvasElement | null
}

/** Three 的 svg_lines 等示例用 SVG 渲染，没有 canvas；截图需要单独走序列化。 */
export function findSvg(stage: HTMLElement | null): SVGSVGElement | null {
  if (!stage) return null
  return stage.querySelector('svg') as SVGSVGElement | null
}

async function rasterizeSvg(
  svg: SVGSVGElement,
  options: ExportOptions,
  backgroundColor: string
): Promise<string> {
  const rect = svg.getBoundingClientRect()
  const width = Math.max(1, Math.round(rect.width || svg.clientWidth || 1200))
  const height = Math.max(1, Math.round(rect.height || svg.clientHeight || 800))
  const clone = svg.cloneNode(true) as SVGSVGElement
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  clone.setAttribute('width', String(width))
  clone.setAttribute('height', String(height))
  // 外链字体/图片在 blob 里可能读不到；至少保证 viewBox 与尺寸一致
  if (!clone.getAttribute('viewBox')) clone.setAttribute('viewBox', `0 0 ${width} ${height}`)
  const source = new XMLSerializer().serializeToString(clone)
  const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  try {
    const image = new Image()
    image.src = url
    await image.decode()
    const ratio = options.pixelRatio ?? 2
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    const context = canvas.getContext('2d')
    if (!context) throw new Error('浏览器不支持 2D 画布')
    context.fillStyle = backgroundColor
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    return canvas.toDataURL('image/png')
  } finally {
    URL.revokeObjectURL(url)
  }
}

function nextFrame(): Promise<void> {
  return new Promise((resolve) => requestAnimationFrame(() => resolve()))
}

/**
 * Three/WebGL 默认 preserveDrawingBuffer=false，点击时直接 toDataURL 会拿到
 * 已清空的缓冲（一张纯白图）。在下一帧回调里读取，此时渲染器刚画完、
 * 浏览器还没合成，能拿到真实画面；连续读两帧取内容更多的一张，兼容
 * 示例自己的 render loop 注册顺序。
 */
async function captureCanvas(canvas: HTMLCanvasElement): Promise<string> {
  let best = ''
  for (let attempt = 0; attempt < 2; attempt += 1) {
    await nextFrame()
    try {
      const dataUrl = canvas.toDataURL('image/png')
      if (dataUrl.length > best.length) best = dataUrl
    } catch {
      // 跨域画布会直接抛 SecurityError，交给调用方提示
      break
    }
  }
  return best
}

/** 判断导出图是否只是透明/纯白空画布，避免把“截图成功但全白”当成成功。 */
async function isProbablyBlank(dataUrl: string): Promise<boolean> {
  if (!dataUrl || dataUrl === 'data:,') return true
  const image = new Image()
  image.src = dataUrl
  try {
    await image.decode()
  } catch {
    return true
  }
  const sample = document.createElement('canvas')
  sample.width = 32
  sample.height = 32
  const context = sample.getContext('2d')
  if (!context) return false
  context.drawImage(image, 0, 0, 32, 32)
  const { data } = context.getImageData(0, 0, 32, 32)
  let opaque = 0
  let colored = 0
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] > 8) {
      opaque += 1
      if (data[i] < 245 || data[i + 1] < 245 || data[i + 2] < 245) colored += 1
    }
  }
  return opaque === 0 || colored === 0
}

/**
 * PNG 导出（截图）。返回失败原因而不是抛异常，工具条可以就地显示。
 */
export async function exportPng(
  stage: HTMLElement | null,
  options: ExportOptions,
  backgroundColor: string
): Promise<ExportResult> {
  const filename = exportFilename(options, 'png')

  const canvas = findCanvas(stage)
  if (!canvas) {
    // SVG 渲染的示例仍应能截图：序列化 SVG 后栅格化，而不是直接报“没有画布”
    const svg = findSvg(stage)
    if (!svg) return { ok: false, reason: '当前示例没有可导出的画布' }
    try {
      const dataUrl = await rasterizeSvg(svg, options, backgroundColor)
      if (!dataUrl || (await isProbablyBlank(dataUrl))) {
        return { ok: false, reason: 'SVG 画布为空，请等场景加载后再截图' }
      }
      downloadDataUrl(dataUrl, filename)
      return { ok: true, filename }
    } catch (e) {
      return { ok: false, reason: e instanceof Error ? e.message : 'SVG 截图失败' }
    }
  }
  try {
    const dataUrl = await captureCanvas(canvas)
    if (!dataUrl || (await isProbablyBlank(dataUrl))) {
      return { ok: false, reason: '画布为空或尚未完成渲染，请等场景加载后再截图' }
    }
    downloadDataUrl(dataUrl, filename)
    return { ok: true, filename }
  } catch {
    return { ok: false, reason: '浏览器拒绝读取画布，请检查跨域纹理或截图权限' }
  }
}
