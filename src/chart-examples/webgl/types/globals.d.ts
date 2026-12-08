/**
 * WebGL 示例运行时动态注入的全局库声明。
 *
 * 这些脚本由示例在运行时通过 <script> 从 public/ 加载（gl-matrix、spritejs、
 * qcharts、topojson 等），不在 npm 依赖里，只在 window 上存在。这里给它们
 * 一个宽松声明，让 tsconfig.webgl.json 能拦住拼写/路径类错误，而不是被
 * “找不到全局名”淹没。
 */
declare const glMatrix: any
declare const spritejs: any
declare const qcharts: any
declare const topojson: any
declare const Canvas2Video: any
