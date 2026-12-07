import * as echarts from 'echarts'
import chinaGeoJson from '@/assets/geo/china.json'

let registered = false

/**
 * 注册全国地图。
 *
 * 多个大屏共用同一份 china.json，registerMap 是全局副作用，重复执行
 * 既浪费解析也会让各组件各自持有一次 GeoJSON；此处统一注册一次。
 */
export function registerChinaMap() {
  if (registered) return
  echarts.registerMap('china', chinaGeoJson as Parameters<typeof echarts.registerMap>[1])
  registered = true
}
