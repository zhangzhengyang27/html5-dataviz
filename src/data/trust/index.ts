/**
 * 可信数据索引：按库拆 JSON，避免单个文件随内容增长后难以 review。
 * 仅覆盖 Top 100 代表性示例；未收录不等于“不可用”，只表示尚未审计。
 */
import echarts from './echarts.json'
import antv from './antv.json'
import three from './three.json'
import webgl from './webgl.json'
import cesium from './cesium.json'
import bigscreen from './bigscreen.json'
import type { TrustIndexEntry, TrustRecord } from '@/types/trust'

const RAW: Record<string, TrustRecord[]> = {
  echarts: echarts as TrustRecord[],
  antv: antv as TrustRecord[],
  three: three as TrustRecord[],
  webgl: webgl as TrustRecord[],
  cesium: cesium as TrustRecord[],
  bigscreen: bigscreen as TrustRecord[],
}

export function trustKey(library: string, id: string): string {
  return `${library}:${id}`
}

export const TRUST_RECORDS: TrustIndexEntry[] = Object.entries(RAW).flatMap(
  ([library, records]) =>
    records.map((record) => ({
      ...record,
      library,
      key: trustKey(library, record.id),
    }))
)

const INDEX = new Map(TRUST_RECORDS.map((record) => [record.key, record]))

export function getTrust(library: string, id: string): TrustIndexEntry | undefined {
  return INDEX.get(trustKey(library, id))
}

/** “已验证”只认 ok；degraded 单独展示，避免把有告警的示例混进可信筛选。 */
export function isVerified(library: string, id: string): boolean {
  return getTrust(library, id)?.runtimeStatus === 'ok'
}

export function verifiedCount(library: string): number {
  return TRUST_RECORDS.filter(
    (record) => record.library === library && record.runtimeStatus === 'ok'
  ).length
}
