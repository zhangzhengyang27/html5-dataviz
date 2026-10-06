#!/usr/bin/env node
// 对指定 id 对做归一化 diff 摘要，量化“差异本质”
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const THREE_DIR = join(REPO, 'src/chart-examples/three')
const DATA = JSON.parse(readFileSync(join(REPO, 'src/data/charts/three.json'), 'utf8'))
const EXCLUDE_PARTS = ['shared', 'stage', 'vendor', 'metadata']

function walkVue(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    const st = statSync(p)
    if (st.isDirectory()) { if (!EXCLUDE_PARTS.includes(name)) walkVue(p, out) }
    else if (name.endsWith('.vue')) out.push(p)
  }
  return out
}
const allVue = walkVue(THREE_DIR).filter((p) => !/ExampleScene\.vue$/.test(p))
const meta = new Map(DATA.map((e) => [e.id, e]))

function fileOf(id) {
  const hit = allVue.find((p) => p.endsWith(`/${id}.vue`))
  if (!hit) throw new Error('no file: ' + id)
  return hit
}
function normalize(src) {
  return src
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => l && !/^(template|script setup|script|style|\/script|\/template|<style)/.test(l))
}
// 行级 LCS diff 的增删行数 + 差异行样本
function diffStats(aLines, bLines) {
  const n = aLines.length, m = bLines.length
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1))
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      dp[i][j] = aLines[i] === bLines[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
  const onlyA = [], onlyB = []
  let i = 0, j = 0
  while (i < n && j < m) {
    if (aLines[i] === bLines[j]) { i++; j++ }
    else if (dp[i + 1][j] >= dp[i][j + 1]) onlyA.push(aLines[i++])
    else onlyB.push(bLines[j++])
  }
  while (i < n) onlyA.push(aLines[i++])
  while (j < m) onlyB.push(bLines[j++])
  return { onlyA, onlyB }
}

const pairs = process.argv.slice(2)
for (let k = 0; k + 1 < pairs.length; k += 2) {
  const a = pairs[k], b = pairs[k + 1]
  const fa = fileOf(a), fb = fileOf(b)
  const la = normalize(readFileSync(fa, 'utf8')), lb = normalize(readFileSync(fb, 'utf8'))
  const { onlyA, onlyB } = diffStats(la, lb)
  const inter = la.length - onlyA.length
  const jac = inter / (la.length + lb.length - inter)
  console.log(`\n===== ${a}〔${meta.get(a)?.title}〕 vs ${b}〔${meta.get(b)?.title}〕`)
  console.log(`  行数 ${la.length} vs ${lb.length}｜相同 ${inter}｜仅A ${onlyA.length}｜仅B ${onlyB.length}｜行Jaccard=${jac.toFixed(2)}`)
  const show = (arr, tag) => {
    console.log(`  --- 仅${tag} (${arr.length}) ---`)
    for (const l of arr.slice(0, 14)) console.log(`    ${l.slice(0, 150)}`)
    if (arr.length > 14) console.log(`    …另有 ${arr.length - 14} 行`)
  }
  show(onlyA, 'A')
  show(onlyB, 'B')
}
