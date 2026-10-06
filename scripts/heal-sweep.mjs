#!/usr/bin/env node
/**
 * sweep 自愈驱动：循环跑剩余条目，检测到 sweep 进程僵死（progress 文件 90 秒无增长）
 * 自动杀掉续跑，直到清单跑完。
 *
 * 轮次隔离：每轮传 SWEEP_DETAIL_FILE=heal-round-N.jsonl，完成判定只认本轮明细——
 * 曾经全局共享 detail.jsonl 且按"出现过即已完成"判定，上一轮失败的条目会被旧行
 * 吞掉造成"剩余 0 条"假绿。
 * 排除清单不再硬编码：以 src/data/charts/three.json 的实际条目为准（下架条目不会出现）。
 */
import { execSync, spawn } from 'node:child_process'
import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs'
import { join } from 'node:path'

const IDS_FILE = process.argv[2]
if (!IDS_FILE || !existsSync(IDS_FILE)) {
  console.error('用法: node scripts/heal-sweep.mjs <ids-file>（每行一个示例 id）')
  process.exit(1)
}
const all = readFileSync(IDS_FILE, 'utf8').trim().split('\n').filter(Boolean)
// three.json 为准：ids-file 里的 id 若已不在库中（被下架）自动跳过
const inLibrary = new Set(JSON.parse(readFileSync('src/data/charts/three.json', 'utf8')).map((e) => e.id))
const PNG_DIR = '/tmp/three-sweep'

let todo = all.filter((id) => inLibrary.has(id))
console.log(`自愈驱动启动：清单 ${all.length} 条，库内有效 ${todo.length} 条`)

let round = 0
while (todo.length > 0) {
  round++
  const batch = todo.slice(0, 65)
  writeFileSync('/tmp/heal-batch.txt', batch.join('\n'))
  const detailFile = `heal-round-${round}-${Date.now()}.jsonl`
  const child = spawn('node', ['scripts/sweep-three.mjs', '--ids-file', '/tmp/heal-batch.txt'], {
    env: { ...process.env, SWEEP_CONCURRENCY: '3', SETTLE_MS: '2500', SWEEP_DETAIL_FILE: detailFile },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  console.log(`[round ${round}] 启动 ${batch.length} 条 (pid ${child.pid}, detail: ${detailFile})`)
  const detailPath = join(PNG_DIR, detailFile)
  let lastSize = 0
  let lastChange = Date.now()
  const timer = setInterval(() => {
    try {
      const s = statSync(detailPath).size
      if (s !== lastSize) { lastSize = s; lastChange = Date.now() }
    } catch { /* 首条未落盘前忽略 */ }
    if (Date.now() - lastChange > 90_000) {
      console.log(`[round ${round}] 90s 无进展，判定僵死，杀掉续跑`)
      try { execSync(`pkill -P ${child.pid}`) } catch { /* ignore */ }
      try { process.kill(child.pid, 'SIGKILL') } catch { /* ignore */ }
    }
  }, 15_000)
  await new Promise((resolve) => {
    child.on('exit', resolve)
    // 上限兜底：单轮最多 25 分钟
    setTimeout(() => { try { process.kill(child.pid, 'SIGKILL') } catch {} ; resolve() }, 25 * 60_000)
  })
  clearInterval(timer)
  // 只认本轮明细
  const done = new Set()
  if (existsSync(detailPath)) {
    for (const ln of readFileSync(detailPath, 'utf8').trim().split('\n')) {
      try { done.add(JSON.parse(ln).id) } catch { /* 忽略坏行 */ }
    }
  }
  todo = todo.filter((id) => !done.has(id))
  console.log(`[round ${round}] 完成，本轮 ${done.size} 条，剩余 ${todo.length}`)
}
console.log('全部跑完')
