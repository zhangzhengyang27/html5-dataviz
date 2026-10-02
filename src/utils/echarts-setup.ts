/**
 * ECharts 全量安装模块（按需加载）
 *
 * 原先在 main.ts 中全量导入 echarts，导致 ~1.1MB 的 echarts 代码被打入入口 chunk，
 * 所有页面首屏都要加载。实际上只有 /data-visualization 下的页面使用 v-chart。
 *
 * 现在改为：由 data-visualization 相关路由在加载页面组件前先加载本模块，
 * echarts 仅在用户访问可视化页面时才被下载和执行。
 */
import * as echarts from 'echarts'

// 抑制 TypeScript 对仅用于副作用导入的未使用变量警告
void echarts

export {}
