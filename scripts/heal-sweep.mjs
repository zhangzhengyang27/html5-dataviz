#!/usr/bin/env node
/**
 * sweep 自愈驱动：循环跑剩余条目，每轮最多 N 条；检测到 sweep 进程僵死
 * （progress 文件 90 秒无增长）自动杀掉续跑，直到清单跑完。
 */
import { execSync, spawn } from 'node:child_process'
import { readFileSync, writeFileSync, existsSync, statSync } from 'node:fs'

const IDS_FILE = process.argv[2]
const all = readFileSync(IDS_FILE, 'utf8').trim().split('\n').filter(Boolean)
const progressFile = '/tmp/three-sweep/detail.jsonl'

const done = new Set()
if (existsSync(progressFile)) {
  for (const ln of readFileSync(progressFile, 'utf8').trim().split('\n')) {
    try { done.add(JSON.parse(ln).id) } catch { /* 忽略坏行 */ }
  }
}
let todo = all.filter((id) => !done.has(id) && !excluded(id))
function excluded(id) {
  return ['textParticle', 'personFirstMove', 'test', 'webgpu_tsl_editor', 'webgpu_tsl_transpiler', 'webgl_morphtargets_webcam'].includes(id)
}
console.log(`自愈驱动启动：剩余 ${todo.length} 条`)

let round = 0
while (todo.length > 0) {
  round++
  const batch = todo.slice(0, 65)
  writeFileSync('/tmp/heal-batch.txt', batch.join('\n'))
  const child = spawn('node', ['scripts/sweep-three.mjs', '--ids-file', '/tmp/heal-batch.txt'], {
    env: { ...process.env, SWEEP_CONCURRENCY: '3', SETTLE_MS: '2500' },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  console.log(`[round ${round}] 启动 ${batch.length} 条 (pid ${child.pid})`)
  const startedSize = existsSync(progressFile) ? statSync(progressFile).size : 0
  let lastSize = startedSize
  let lastChange = Date.now()
  const timer = setInterval(() => {
    try {
      const s = statSync(progressFile).size
      if (s !== lastSize) { lastSize = s; lastChange = Date.now() }
    } catch { /* ignore */ }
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
  const done2 = new Set()
  if (existsSync(progressFile)) {
    for (const ln of readFileSync(progressFile, 'utf8').trim().split('\n')) {
      try { done2.add(JSON.parse(ln).id) } catch { /* 忽略 */ }
    }
  }
  todo = all.filter((id) => !done2.has(id) && !excluded(id))
  console.log(`[round ${round}] 完成，剩余 ${todo.length}`)
}
console.log('全部跑完')
