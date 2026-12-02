#!/usr/bin/env node
/**
 * three 库“971 条是否都需要”排查报告生成器。
 *
 * 输出：
 *   docs/THREE-PRUNE-LIST-2026-12-02.html  单文件报告（清单可搜索/可导出 CSV）
 *   docs/three-prune-list-2026-12-02.csv   机器可读清单
 *
 * 口径（2026-12-02 用户拍板）：
 *   - 课程 129（three-project 105 + threejs-lesson 24）与 WebXR 26 保留，单独分区，不删除；
 *   - WebGPU 只删 78 条与 WebGL 同场景的镜像，保留 135 条 WebGPU 独有；
 *   - 工具/自测/导出/沙盒 28 条从主库下架；
 *   - 同题材第三方变体 20 条建议合并到代表作。
 *
 * 这不是自动删除脚本：只产出清单，不动 three.json / 组件 / 资产。
 *
 * 一次性脚本：口径基于 2026-12-02 瘦身前的 971 条快照。执行瘦身后 three.json 已变为
 * 845 条，重跑会因 expected 断言失败；清单本身已是最终交付物，无需再生成。
 */
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs'
import { join, dirname, resolve, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const DATA = JSON.parse(readFileSync(join(REPO, 'src/data/charts/three.json'), 'utf8'))
if (DATA.length !== 971) {
  console.error(
    `[gen-three-prune-report] 当前 three.json 为 ${DATA.length} 条；本脚本只适用于瘦身前 971 条快照。`
  )
  console.error('清单已生成：docs/THREE-PRUNE-LIST-2026-12-02.html / .csv，无需重跑。')
  process.exit(1)
}
const THREE_DIR = join(REPO, 'src/chart-examples/three')
const OUT_HTML = join(REPO, 'docs/THREE-PRUNE-LIST-2026-12-02.html')
const OUT_CSV = join(REPO, 'docs/three-prune-list-2026-12-02.csv')

// ── 来源：按组件文件所在的一级目录判定（与 three README 的 6 源一致）──────────
const EXCLUDE_PARTS = new Set(['shared', 'stage', 'vendor', 'metadata'])
function walkVue(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    const st = statSync(p)
    if (st.isDirectory()) {
      if (!EXCLUDE_PARTS.has(name)) walkVue(p, out)
    } else if (name.endsWith('.vue')) out.push(p)
  }
  return out
}
const fileById = new Map()
for (const f of walkVue(THREE_DIR).filter((p) => !/ExampleScene\.vue$/.test(p))) {
  const id = f.slice(f.lastIndexOf(sep) + 1, -4)
  if (!fileById.has(id)) fileById.set(id, f)
}
const sourceOf = (entry) => {
  const f = fileById.get(entry.id)
  return f ? relative(THREE_DIR, f).split(sep)[0] : '?'
}
const SOURCE_LABEL = {
  'threejs-official': '官方',
  'three-cesium-examples': '第三方',
  'three-project': '课程',
  'threejs-lesson': '课程',
  'granary-3d': '专题',
  'earth-lessons': '专题',
}
const byId = new Map(DATA.map((e) => [e.id, e]))
const ids = new Set(byId.keys())
const slim = (e) => ({
  id: e.id,
  title: e.title,
  category: e.category,
  source: sourceOf(e),
  sourceLabel: SOURCE_LABEL[sourceOf(e)] ?? sourceOf(e),
  description: e.description ?? '',
})

// ── A1：78 条 WebGPU 镜像（与 WebGL 同场景，仅渲染后端不同）──────────────────
function findMirror(id) {
  const base = id.slice('webgpu_'.length)
  const candidates = ['webgl_' + base]
  if (base.startsWith('textures_')) candidates.push('webgl_materials_texture_' + base.slice('textures_'.length))
  if (base.startsWith('materials_')) candidates.push('webgl_' + base)
  candidates.push('webgl_tsl_' + base)
  return candidates.find((c) => ids.has(c))
}

// 工具页判定（先算，A1 里 4 条同时是工具页的镜像要打备注）
const TOOL_RULES = [
  { re: /^webgl_furnace_test$|^webgpu_furnace_test$/, reason: '白炉基准测试：画面为纯白炉体，用于校验光照/材质，不是演示' },
  { re: /^webgl_pmrem_test$|^webgpu_pmrem_test$/, reason: 'PMREM 白炉测试：校验预过滤环境贴图，不可视作案例' },
  { re: /^webgl_test_memory2?$|^webgpu_test_memory$/, reason: '内存回收测试页：验证 dispose 与 GPU 资源释放' },
  { re: /^webgl_test_wide_gamut$/, reason: '广色域显示测试页：验证颜色空间与显示器表现' },
  { re: /^misc_uv_tests$/, reason: 'UV 映射测试场：检查贴图坐标，不是成品演示' },
  { re: /^svg_sandbox$|^css3d_sandbox$|^webaudio_sandbox$|^webgpu_sandbox$/, reason: '沙盒/自由试验页：没有固定演示内容' },
  { re: /^misc_exporter_/, reason: '导出器工具页：核心是导出按钮与文件格式，不是场景演示' },
  { re: /^webgl_performance$|^webgpu_performance$|^webgl_shadowmap_performance$|^webgl_instancing_performance$|^webgpu_performance_renderbundle$/, reason: '性能基准页：用于压测，不是演示案例' },
  { re: /^webgl_geometry_spline_editor$/, reason: '曲线编辑器工具页：交互式建模工具，不是成品示例' },
  { re: /^webgl_materials_modified$/, reason: '在线修改材质工具页：调试材质参数用' },
  { re: /^webgl_shadowmap_viewer$/, reason: '阴影贴图调试查看器：排查阴影用' },
  { re: /^webgl_multiple_scenes_comparison$/, reason: '多场景对比调试页：并排比较渲染结果用' },
]
const toolReason = (id) => TOOL_RULES.find((r) => r.re.test(id))?.reason
const toolHit = (e) => Boolean(toolReason(e.id))

const A1 = DATA.filter((e) => e.id.startsWith('webgpu_'))
  .map((e) => {
    const mirror = findMirror(e.id)
    if (!mirror) return null
    return {
      ...slim(e),
      mirror: byId.get(mirror).id,
      mirrorTitle: byId.get(mirror).title,
      mirrorIsTool: toolHit(byId.get(mirror)),
      dualTool: toolHit(e),
    }
  })
  .filter(Boolean)

// ── A2：28 条工具页（排除 A1 的 4 条镜像、排除 XR 分区里的 webxr_vr_sandbox）──
const A1Ids = new Set(A1.map((x) => x.id))
const A2 = DATA.filter((e) => toolHit(e) && !A1Ids.has(e.id) && e.category !== 'WebXR 专题').map((e) => ({
  ...slim(e),
  reason: toolReason(e.id),
}))

// ── B：20 条同题材合并（不是代码重复，是编辑取舍）────────────────────────────
const MERGE_GROUPS = [
  ['dissolve', 'dissolveAnimate', '静态溶解与动画版同源，动画版覆盖完整过程'],
  ['downSnow', 'sceneSnowEffect', '基础下雪粒子，场景雪有完整环境与景深'],
  ['snowParticle', 'sceneSnowEffect', '雪花粒子，与场景雪同题材'],
  ['personAnimation', 'personThirdMove', '同为第三人称移动，后者交互更完整'],
  ['gsapBasic', 'gsapCollection', 'GSAP 基础用法，动画合集已覆盖'],
  ['gsapAnimate', 'gsapCollection', 'GSAP 单段动画，动画合集已覆盖'],
  ['gsapTimeLine', 'gsapCollection', 'GSAP 时间轴，动画合集已覆盖'],
  ['radarShader', 'radarScan', '雷达扫描着色器版，标记版信息更完整'],
  ['radarScanShader', 'radarScan', '雷达扫描着色器版，与标记版同题材'],
  ['fenceWall', 'fenceShader', '围墙着色器，与围栏着色器同题材'],
  ['drawFence', 'fenceShader', '绘制围栏，与围栏着色器同题材'],
  ['sportFence', 'fenceShader', '流动围栏，与围栏着色器同题材'],
  ['扩散圈', '3DCircle', '扩散圈，与扩散半球同题材'],
  ['circleWave', '3DCircle', '圆波扫光，与扩散半球同题材'],
  ['wallShader', '3DCircle', '扩散圆墙，与扩散半球同题材'],
  ['flowLine', 'flyLine', '贴图飞线，与飞线效果同题材'],
  ['diffuseLine', 'flyLine', '发散飞线，与飞线效果同题材'],
  ['particleFire', 'realFire', '粒子烟花，与真实火焰同题材'],
  ['fireParticles', 'realFire', '粒子火焰，与真实火焰同题材'],
  ['zmdFence', 'zmdIndex', '终末地同一场景，保留登录入口作为代表'],
]
const B = MERGE_GROUPS.map(([id, keep, reason]) => {
  const e = byId.get(id)
  if (!e) throw new Error(`merge 条目不存在: ${id}`)
  if (!byId.has(keep)) throw new Error(`merge 目标不存在: ${keep}`)
  return { ...slim(e), keep, keepTitle: byId.get(keep).title, reason }
})

// ── C：155 条单独分区（129 课程 + 26 XR）────────────────────────────────────
const courseEntries = DATA.filter((e) => ['three-project', 'threejs-lesson'].includes(sourceOf(e)))
const xrEntries = DATA.filter((e) => e.category === 'WebXR 专题')
const C = [
  ...courseEntries.map((e) => ({ ...slim(e), section: 'course', sectionLabel: '课程' })),
  ...xrEntries.map((e) => ({ ...slim(e), section: 'xr', sectionLabel: 'XR' })),
]

// ── 保留主库 ────────────────────────────────────────────────────────────────
const removedIds = new Set([...A1Ids, ...A2.map((x) => x.id), ...B.map((x) => x.id)])
const separateIds = new Set(C.map((x) => x.id))
const KEEP = DATA.filter((e) => !removedIds.has(e.id) && !separateIds.has(e.id)).map(slim)

// ── 断言：报告数字必须与口径一致，漂移时直接失败 ─────────────────────────────
const expected = { total: 971, a1: 78, a2: 28, b: 20, c: 155, main: 690 }
const actual = { total: DATA.length, a1: A1.length, a2: A2.length, b: B.length, c: C.length, main: KEEP.length }
for (const [k, v] of Object.entries(expected)) {
  if (actual[k] !== v) throw new Error(`口径漂移：${k} expected ${v}, got ${actual[k]}`)
}

// ── 统计 ────────────────────────────────────────────────────────────────────
const countBy = (arr, key) => arr.reduce((m, x) => ((m[key(x)] = (m[key(x)] ?? 0) + 1), m), {})
const keepCats = Object.entries(countBy(KEEP, (x) => x.category)).sort((a, b) => b[1] - a[1])
const keepSources = Object.entries(countBy(KEEP, (x) => x.sourceLabel)).sort((a, b) => b[1] - a[1])
const courseBySource = countBy(courseEntries, (x) => sourceOf(x))
const afterCutsTotal = DATA.length - removedIds.size

// ── HTML 工具 ───────────────────────────────────────────────────────────────
const esc = (s) =>
  String(s ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const chip = (text, tone = '') => `<span class="chip ${tone}">${esc(text)}</span>`
const sourceChip = (x) => chip(x.sourceLabel, x.sourceLabel === '官方' ? 'blue' : x.sourceLabel === '第三方' ? 'green' : 'gray')

function table(rows, cols, empty = '无') {
  if (!rows.length) return `<p class="empty">${esc(empty)}</p>`
  const head = cols.map((c) => `<th>${esc(c.label)}</th>`).join('')
  const body = rows
    .map((r, i) => {
      const tds = cols.map((c) => `<td>${c.render(r, i)}</td>`).join('')
      return `<tr data-search="${esc(
        Object.values(r)
          .filter((v) => typeof v === 'string' || typeof v === 'number')
          .join(' ')
      )}">${tds}</tr>`
    })
    .join('')
  return `<div class="table-wrap"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`
}

const rowsA1 = table(
  A1,
  [
    { label: '#', render: (r, i) => `<span class="num">${i + 1}</span>` },
    { label: '条目 ID', render: (r) => `<code>${esc(r.id)}</code>` },
    { label: '标题', render: (r) => `<strong>${esc(r.title)}</strong>` },
    { label: '分类', render: (r) => chip(r.category) },
    {
      label: '保留的 WebGL 版',
      render: (r) =>
        `<code>${esc(r.mirror)}</code><br><span class="muted">${esc(r.mirrorTitle)}</span>${
          r.mirrorIsTool ? ' ' + chip('原版同属工具页', 'orange') : ''
        }`,
    },
  ],
  '没有命中'
)

const rowsA2 = table(
  A2,
  [
    { label: '#', render: (r, i) => `<span class="num">${i + 1}</span>` },
    { label: '条目 ID', render: (r) => `<code>${esc(r.id)}</code>` },
    { label: '标题', render: (r) => `<strong>${esc(r.title)}</strong>` },
    { label: '分类', render: (r) => chip(r.category) },
    { label: '下架理由', render: (r) => `<span class="reason">${esc(r.reason)}</span>` },
  ],
  '没有命中'
)

const rowsB = table(
  B,
  [
    { label: '#', render: (r, i) => `<span class="num">${i + 1}</span>` },
    { label: '待合并条目', render: (r) => `<code>${esc(r.id)}</code><br><strong>${esc(r.title)}</strong>` },
    {
      label: '合并到',
      render: (r) => `<code>${esc(r.keep)}</code><br><span class="muted">${esc(r.keepTitle)}</span>`,
    },
    { label: '理由', render: (r) => `<span class="reason">${esc(r.reason)}</span>` },
  ],
  '没有命中'
)

const rowsCourse = table(
  C.filter((x) => x.section === 'course'),
  [
    { label: '#', render: (r, i) => `<span class="num">${i + 1}</span>` },
    { label: '条目 ID', render: (r) => `<code>${esc(r.id)}</code>` },
    { label: '标题', render: (r) => `<strong>${esc(r.title)}</strong>` },
    { label: '分类', render: (r) => chip(r.category) },
    { label: '来源', render: (r) => sourceChip(r) },
  ],
  '没有命中'
)

const rowsXr = table(
  C.filter((x) => x.section === 'xr'),
  [
    { label: '#', render: (r, i) => `<span class="num">${i + 1}</span>` },
    { label: '条目 ID', render: (r) => `<code>${esc(r.id)}</code>` },
    { label: '标题', render: (r) => `<strong>${esc(r.title)}</strong>` },
    { label: '分类', render: (r) => chip(r.category) },
    { label: '来源', render: (r) => sourceChip(r) },
  ],
  '没有命中'
)

const catRows = keepCats
  .map(
    ([name, n]) => `<div class="dist-row">
      <span class="dist-name">${esc(name)}</span>
      <span class="dist-bar"><i style="width:${((n / KEEP.length) * 100).toFixed(2)}%"></i></span>
      <span class="dist-num">${n}</span>
    </div>`
  )
  .join('')

const sourceRows = keepSources
  .map(
    ([name, n]) => `<div class="dist-row">
      <span class="dist-name">${esc(name)}</span>
      <span class="dist-bar"><i style="width:${((n / KEEP.length) * 100).toFixed(2)}%"></i></span>
      <span class="dist-num">${n}</span>
    </div>`
  )
  .join('')

const html = `<!doctype html>
<html lang="zh-CN" data-theme="light">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Three.js 971 条示例必要性排查 · html5-dataviz</title>
<style>
  :root{
    color-scheme: light;
    --bg:#f6f7f9; --bg2:#eef1f5; --card:#ffffff; --card2:#fbfcfd;
    --text:#0b1220; --muted:#5f6b7a; --faint:#8a95a5;
    --line:#e3e8ef; --line2:#d5dce6;
    --blue:#0a84ff; --blue-soft:#e8f2ff;
    --green:#1f9d63; --green-soft:#e8f7ef;
    --orange:#c77700; --orange-soft:#fff4e0;
    --red:#d93a3a; --red-soft:#ffecec;
    --violet:#6d5ce7; --violet-soft:#efedff;
    --shadow:0 1px 2px rgba(10,20,40,.04),0 8px 30px rgba(10,20,40,.06);
    --radius:18px;
  }
  html[data-theme="dark"]{
    color-scheme: dark;
    --bg:#080c12; --bg2:#0d131b; --card:#111923; --card2:#0e151e;
    --text:#e9eef6; --muted:#9aa7b8; --faint:#6f7d90;
    --line:#202b38; --line2:#2b3949;
    --blue:#4aa3ff; --blue-soft:#10263d;
    --green:#4cc38a; --green-soft:#0f2a1e;
    --orange:#e0a458; --orange-soft:#2e2110;
    --red:#ff6b6b; --red-soft:#321416;
    --violet:#a99cff; --violet-soft:#1d1a3a;
    --shadow:0 1px 2px rgba(0,0,0,.3),0 18px 50px rgba(0,0,0,.25);
  }
  *{box-sizing:border-box}
  html{scroll-behavior:smooth}
  body{
    margin:0; background:
      radial-gradient(900px 480px at 12% -8%, var(--blue-soft), transparent 60%),
      radial-gradient(700px 420px at 92% 0%, var(--violet-soft), transparent 55%),
      var(--bg);
    color:var(--text);
    font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;
    line-height:1.6; letter-spacing:-.01em;
  }
  a{color:inherit}
  code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:12.5px;letter-spacing:0}
  .wrap{max-width:1180px;margin:0 auto;padding:0 24px}
  .hero{padding:34px 0 18px}
  .topbar{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:14px 18px;border:1px solid var(--line);background:color-mix(in srgb,var(--card) 82%,transparent);backdrop-filter:blur(14px);border-radius:999px;box-shadow:var(--shadow)}
  .brand{display:flex;align-items:center;gap:10px;font-weight:650;font-size:13px;letter-spacing:-.02em}
  .logo{width:26px;height:26px;border-radius:8px;background:linear-gradient(135deg,var(--blue),var(--violet));display:grid;place-items:center;color:#fff;font-size:12px;font-weight:800}
  .crumb{color:var(--faint);font-weight:500}
  .top-actions{display:flex;align-items:center;gap:8px}
  .btn{border:1px solid var(--line2);background:var(--card);color:var(--text);border-radius:999px;padding:7px 12px;font:inherit;font-size:12.5px;font-weight:600;cursor:pointer;transition:.18s ease}
  .btn:hover{border-color:var(--blue);color:var(--blue)}
  .hero h1{font-size:clamp(34px,5vw,58px);line-height:1.08;letter-spacing:-.045em;margin:42px 0 16px;max-width:960px;font-weight:720}
  .hero h1 em{font-style:normal;color:var(--blue)}
  .nowrap{white-space:nowrap}
  .lede{font-size:16.5px;color:var(--muted);max-width:820px;margin:0 0 22px}
  .meta{display:flex;flex-wrap:wrap;gap:8px 18px;color:var(--faint);font-size:12.5px}
  .meta b{color:var(--text);font-weight:600}
  .stats{display:grid;grid-template-columns:repeat(5,1fr);gap:12px;margin:28px 0 8px}
  .stat{background:var(--card);border:1px solid var(--line);border-radius:var(--radius);padding:18px 18px 16px;box-shadow:var(--shadow);position:relative;overflow:hidden}
  .stat:before{content:"";position:absolute;inset:0 auto 0 0;width:3px;background:var(--blue)}
  .stat.green:before{background:var(--green)} .stat.orange:before{background:var(--orange)} .stat.violet:before{background:var(--violet)} .stat.red:before{background:var(--red)}
  .stat .k{font-size:12px;color:var(--muted);font-weight:600}
  .stat .v{font-size:34px;line-height:1.1;font-weight:720;letter-spacing:-.04em;margin-top:8px;font-variant-numeric:tabular-nums}
  .stat .s{font-size:12px;color:var(--faint);margin-top:5px}
  .card{background:var(--card);border:1px solid var(--line);border-radius:var(--radius);box-shadow:var(--shadow)}
  .verdict{margin:26px 0;padding:26px 28px}
  .verdict h2{margin:0 0 10px;font-size:20px;letter-spacing:-.03em}
  .verdict p{margin:0 0 10px;color:var(--muted);font-size:14.5px;max-width:980px}
  .verdict p:last-child{margin-bottom:0}
  .verdict strong{color:var(--text)}
  .callout{margin-top:16px;padding:12px 14px;border-radius:12px;background:var(--blue-soft);border:1px solid color-mix(in srgb,var(--blue) 24%,var(--line));color:var(--muted);font-size:13.5px}
  .callout b{color:var(--text)}
  .flow{display:flex;align-items:stretch;gap:8px;overflow:auto;padding:4px 0 10px;margin:14px 0 4px}
  .step{flex:1 0 150px;background:var(--card2);border:1px solid var(--line);border-radius:14px;padding:13px 14px;position:relative}
  .step .n{font-size:11px;color:var(--faint);font-weight:700;letter-spacing:.08em;text-transform:uppercase}
  .step .t{font-size:20px;font-weight:720;letter-spacing:-.03em;margin-top:4px;font-variant-numeric:tabular-nums}
  .step .d{font-size:11.5px;color:var(--muted);margin-top:2px;line-height:1.45}
  .step:not(:last-child):after{content:"→";position:absolute;right:-12px;top:50%;transform:translateY(-50%);color:var(--faint);font-size:14px;z-index:1}
  .step.cut:before{content:"";position:absolute;inset:0 auto 0 0;width:3px;border-radius:14px 0 0 14px;background:var(--red)}
  nav.toc{position:sticky;top:10px;z-index:20;margin:18px 0 22px;padding:8px;background:color-mix(in srgb,var(--card) 86%,transparent);backdrop-filter:blur(14px);border:1px solid var(--line);border-radius:999px;display:flex;gap:4px;overflow:auto;box-shadow:var(--shadow)}
  nav.toc a{flex:0 0 auto;text-decoration:none;color:var(--muted);font-size:12.5px;font-weight:600;padding:7px 11px;border-radius:999px}
  nav.toc a:hover{background:var(--blue-soft);color:var(--blue)}
  section.panel{margin:30px 0}
  .panel-head{display:flex;align-items:flex-end;justify-content:space-between;gap:18px;margin:0 0 12px;flex-wrap:wrap}
  .panel-head h2{margin:0;font-size:clamp(24px,3vw,34px);letter-spacing:-.04em;line-height:1.15}
  .panel-head .desc{color:var(--muted);font-size:14px;max-width:720px;margin:6px 0 0}
  .badge{display:inline-flex;align-items:center;gap:6px;border-radius:999px;padding:6px 10px;font-size:12px;font-weight:650;background:var(--red-soft);color:var(--red);border:1px solid color-mix(in srgb,var(--red) 20%,var(--line))}
  .badge.green{background:var(--green-soft);color:var(--green);border-color:color-mix(in srgb,var(--green) 20%,var(--line))}
  .badge.violet{background:var(--violet-soft);color:var(--violet);border-color:color-mix(in srgb,var(--violet) 20%,var(--line))}
  .badge.orange{background:var(--orange-soft);color:var(--orange);border-color:color-mix(in srgb,var(--orange) 20%,var(--line))}
  .subhead{display:flex;align-items:center;gap:10px;margin:22px 0 8px;font-size:14px;font-weight:700;letter-spacing:-.01em}
  .subhead .pill{font-size:11px;font-weight:650;color:var(--muted);background:var(--bg2);border:1px solid var(--line);border-radius:999px;padding:3px 8px}
  .table-tools{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:10px 0;flex-wrap:wrap}
  .search{flex:1 1 280px;max-width:460px;display:flex;align-items:center;gap:8px;border:1px solid var(--line2);background:var(--card);border-radius:12px;padding:9px 12px}
  .search input{border:0;outline:0;background:transparent;color:var(--text);font:inherit;font-size:13.5px;width:100%}
  .search svg{flex:0 0 auto;color:var(--faint)}
  .muted{color:var(--faint);font-size:12px}
  .table-wrap{overflow:auto;border:1px solid var(--line);border-radius:14px;background:var(--card);max-height:620px}
  table{border-collapse:separate;border-spacing:0;width:100%;font-size:13px}
  thead th{position:sticky;top:0;z-index:2;background:var(--card2);text-align:left;font-size:11.5px;letter-spacing:.05em;text-transform:uppercase;color:var(--faint);font-weight:700;padding:10px 12px;border-bottom:1px solid var(--line);white-space:nowrap}
  tbody td{padding:11px 12px;border-bottom:1px solid var(--line);vertical-align:top}
  tbody tr:last-child td{border-bottom:0}
  tbody tr:hover td{background:color-mix(in srgb,var(--blue-soft) 42%,transparent)}
  td strong{font-weight:650}
  .num{color:var(--faint);font-variant-numeric:tabular-nums;font-size:12px}
  .reason{color:var(--muted);font-size:12.5px;line-height:1.55}
  .chip{display:inline-block;padding:2px 7px;border-radius:999px;font-size:11px;font-weight:600;background:var(--bg2);border:1px solid var(--line);color:var(--muted);white-space:nowrap}
  .chip.blue{background:var(--blue-soft);color:var(--blue);border-color:color-mix(in srgb,var(--blue) 22%,var(--line))}
  .chip.green{background:var(--green-soft);color:var(--green);border-color:color-mix(in srgb,var(--green) 22%,var(--line))}
  .chip.orange{background:var(--orange-soft);color:var(--orange);border-color:color-mix(in srgb,var(--orange) 22%,var(--line))}
  .chip.gray{background:var(--bg2);color:var(--muted)}
  .note{margin:10px 0 0;padding:10px 12px;border-left:2px solid var(--orange);background:var(--orange-soft);color:var(--muted);font-size:12.5px;border-radius:0 10px 10px 0}
  .grid2{display:grid;grid-template-columns:1.15fr .85fr;gap:14px}
  .dist{padding:18px 20px}
  .dist h3{margin:0 0 14px;font-size:14px;letter-spacing:-.01em}
  .dist-row{display:grid;grid-template-columns:110px 1fr 42px;align-items:center;gap:10px;margin:7px 0;font-size:12px}
  .dist-name{color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .dist-bar{height:7px;background:var(--bg2);border-radius:999px;overflow:hidden}
  .dist-bar i{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,var(--blue),var(--violet))}
  .dist-num{text-align:right;color:var(--text);font-weight:650;font-variant-numeric:tabular-nums}
  details.more{margin-top:12px;border:1px solid var(--line);border-radius:14px;background:var(--card);overflow:hidden}
  details.more summary{cursor:pointer;padding:13px 16px;font-weight:650;font-size:13px;color:var(--muted);list-style:none}
  details.more summary::-webkit-details-marker{display:none}
  details.more summary:before{content:"＋";display:inline-block;margin-right:8px;color:var(--blue);font-weight:800}
  details.more[open] summary:before{content:"－"}
  details.more .inner{padding:0 14px 14px}
  .plan{counter-reset:step;display:grid;gap:10px}
  .plan .item{display:grid;grid-template-columns:34px 1fr;gap:12px;padding:14px 16px;background:var(--card);border:1px solid var(--line);border-radius:14px}
  .plan .item:before{counter-increment:step;content:counter(step);width:28px;height:28px;border-radius:9px;background:var(--blue-soft);color:var(--blue);display:grid;place-items:center;font-size:12px;font-weight:800}
  .plan h4{margin:1px 0 3px;font-size:13.5px}
  .plan p{margin:0;color:var(--muted);font-size:12.5px;line-height:1.6}
  .method{padding:22px 24px}
  .method ul{margin:8px 0 0;padding-left:18px;color:var(--muted);font-size:13px}
  .method li{margin:6px 0}
  .method b{color:var(--text)}
  footer{padding:34px 0 50px;color:var(--faint);font-size:12px;display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap}
  .empty{padding:16px;color:var(--faint)}
  @media (max-width:960px){
    .stats{grid-template-columns:repeat(2,1fr)}
    .stat:last-child{grid-column:span 2}
    .grid2{grid-template-columns:1fr}
  }
  @media (max-width:640px){
    .wrap{padding:0 14px}
    .hero{padding-top:18px}
    .hero h1{margin-top:30px}
    .topbar{border-radius:16px}
    .crumb{display:none}
    .stats{grid-template-columns:1fr 1fr}
    .stat .v{font-size:27px}
    .flow .step{flex-basis:132px}
    nav.toc{top:6px}
    .table-wrap{max-height:520px}
    thead th,tbody td{padding:9px 10px}
  }
  @media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}*{transition:none!important}}
</style>
</head>
<body>
<div class="wrap">
  <header class="hero">
    <div class="topbar">
      <div class="brand"><span class="logo">3D</span><span>html5-dataviz</span><span class="crumb">/ three / prune audit</span></div>
      <div class="top-actions">
        <button class="btn" id="csvBtn" type="button">导出 CSV</button>
        <button class="btn" id="themeBtn" type="button">深色</button>
      </div>
    </div>
    <h1>971 条 Three.js 示例，<em class="nowrap">哪些真的需要？</em></h1>
    <p class="lede">四层重复度排查后的处置清单：确认下架 106 条，建议合并 20 条，155 条课程/XR 保留但单独分区，主库最终保留 690 条。</p>
    <div class="meta">
      <span>排查日期 <b>2026-12-02</b></span>
      <span>数据源 <b>src/data/charts/three.json</b></span>
      <span>全量 <b>971</b> 条 · 13 个分类</span>
      <span>结论 <b>不是都需要，但也没有大规模注水</b></span>
    </div>
  </header>

  <section class="stats" aria-label="关键数字">
    <div class="stat"><div class="k">原始条目</div><div class="v">971</div><div class="s">全部已发布、有组件</div></div>
    <div class="stat red"><div class="k">确认下架</div><div class="v">106</div><div class="s">78 镜像 + 28 工具页</div></div>
    <div class="stat orange"><div class="k">建议合并</div><div class="v">20</div><div class="s">同题材保留代表作</div></div>
    <div class="stat violet"><div class="k">单独分区</div><div class="v">155</div><div class="s">课程 129 + XR 26</div></div>
    <div class="stat green"><div class="k">主库保留</div><div class="v">690</div><div class="s">约 700，符合中度瘦身</div></div>
  </section>

  <section class="card verdict">
    <h2>结论：真正“功能重复”的主要是 78 条 WebGPU 镜像。</h2>
    <p><strong>971 条里没有大规模复制粘贴。</strong>id/标题无重复，组件代码精确重复 0 条；近似重复（Jaccard ≥ 0.72）只有 38 簇 / 78 条，其中 29 簇是同一场景的 WebGL ↔ WebGPU 双版本，其余 9 簇是物理三引擎、HDR/EXR、PMREM 两种投影等少量变体。</p>
    <p><strong>数量感来自结构，不是水分。</strong>官方 three.js 582 条，覆盖 API 全景；third-party 258 条，补足城市/地图/飞线/雷达等中文大屏效果；课程 129 条与官方主题高度重叠，但对新手有体系化价值；另有 2 条专题。课程与 XR 单独分区后，主库是 816 条，再做下架与合并就是 690 条。</p>
    <p><strong>删除条目的收益是维护成本与浏览信噪比，不是首屏性能。</strong>所有示例都是按需 chunk，971 条不会把首页压垮；真正的成本是逐条维护、验收与内容治理。</p>
    <div class="callout"><b>本轮口径</b>：WebGPU 只删 78 条与 WebGL 同场景的镜像，保留 135 条独有（compute/TSL 等）；课程 129 与 XR 26 不删，改为独立分区；工具/自测/导出/沙盒 28 条从主库下架；20 条同题材变体建议合并到代表作。</div>
  </section>

  <div class="flow" aria-label="数量变化">
    <div class="step"><div class="n">原始</div><div class="t">971</div><div class="d">全量条目</div></div>
    <div class="step cut"><div class="n">分区</div><div class="t">−155</div><div class="d">课程 / XR 移出主库</div></div>
    <div class="step"><div class="n">主库</div><div class="t">816</div><div class="d">默认可浏览</div></div>
    <div class="step cut"><div class="n">下架</div><div class="t">−78</div><div class="d">WebGPU 镜像</div></div>
    <div class="step cut"><div class="n">下架</div><div class="t">−28</div><div class="d">工具 / 自测页</div></div>
    <div class="step cut"><div class="n">合并</div><div class="t">−20</div><div class="d">同题材变体</div></div>
    <div class="step"><div class="n">最终主库</div><div class="t">690</div><div class="d">另加课程 129 + XR 26</div></div>
  </div>

  <nav class="toc" aria-label="目录">
    <a href="#confirmed">A · 确认下架 106</a>
    <a href="#merge">B · 建议合并 20</a>
    <a href="#separate">C · 单独分区 155</a>
    <a href="#keep">D · 主库保留 690</a>
    <a href="#plan">执行方案</a>
    <a href="#method">排查方法</a>
  </nav>

  <section class="panel" id="confirmed">
    <div class="panel-head">
      <div>
        <div class="badge">A · 确认下架 106</div>
        <h2>78 条镜像 + 28 条工具页</h2>
        <p class="desc">镜像全部有 WebGL 同场景原版；工具页不是演示内容。两者都不影响主库的“可看性”，只是减少重复与维护面。</p>
      </div>
    </div>

    <div class="table-tools">
      <label class="search"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="q" type="search" placeholder="搜索 ID、标题、分类或理由…" /></label>
      <span class="muted" id="qcount">共 106 条待下架</span>
    </div>

    <div class="subhead">A1 · WebGPU 镜像 <span class="pill">78 条</span></div>
    ${rowsA1}
    <p class="note">其中 <code>webgpu_furnace_test</code>、<code>webgpu_pmrem_test</code>、<code>webgpu_performance</code>、<code>webgpu_test_memory</code> 既是 WebGPU 镜像、又是工具页，已计入 A1；它们对应的 WebGL 工具页在 A2，两个版本都会下架。</p>

    <div class="subhead">A2 · 工具 / 自测 / 导出 / 沙盒 <span class="pill">28 条</span></div>
    ${rowsA2}
    <p class="note"><code>webxr_vr_sandbox</code> 虽然也是沙盒，但属于 WebXR 分区，按“XR 全保留”口径不动；其余 4 个 WebGPU 工具页已计入 A1，避免重复计数。</p>
  </section>

  <section class="panel" id="merge">
    <div class="panel-head">
      <div>
        <div class="badge orange">B · 建议合并 20</div>
        <h2>同题材变体，保留代表作</h2>
        <p class="desc">这批不是代码重复（行 Jaccard 多在 0.1–0.2），而是“同一视觉母题的不同实现”。删掉不会损失能力覆盖，但会损失一点风格差异；可按行否决。</p>
      </div>
    </div>
    ${rowsB}
    <p class="note">合并方式二选一：① 直接从 three.json / manifest 移除，代表作已覆盖；② 后续做一个“系列切换”组件（类似 earth-lessons 的 GUI 下拉），把多条合成 1 条。当前清单按方式①估算数量。</p>
  </section>

  <section class="panel" id="separate">
    <div class="panel-head">
      <div>
        <div class="badge violet">C · 单独分区 155</div>
        <h2>课程 129 + XR 26，保留但不混排</h2>
        <p class="desc">不删除任何条目，只加 <code>section</code> 标记：主库默认只展示 example；课程与 XR 在列表页作为独立入口。这样既保留体系化内容，又让主库回到 816 条。</p>
      </div>
    </div>
    <div class="grid2">
      <div class="card dist">
        <h3>课程 129 条 · 来源</h3>
        <div class="dist-row"><span class="dist-name">three-project</span><span class="dist-bar"><i style="width:${((courseBySource['three-project'] / 129) * 100).toFixed(1)}%"></i></span><span class="dist-num">${courseBySource['three-project']}</span></div>
        <div class="dist-row"><span class="dist-name">threejs-lesson</span><span class="dist-bar"><i style="width:${((courseBySource['threejs-lesson'] / 129) * 100).toFixed(1)}%"></i></span><span class="dist-num">${courseBySource['threejs-lesson']}</span></div>
        <p class="muted" style="margin:14px 0 0">课程与官方示例在材质、灯光、控制器、动画、后期上高度同题；价值在“递进式教学”，不在新增能力。</p>
      </div>
      <div class="card dist">
        <h3>WebXR 26 条 · 设备门槛</h3>
        <div class="dist-row"><span class="dist-name">AR</span><span class="dist-bar"><i style="width:${((4 / 26) * 100).toFixed(1)}%"></i></span><span class="dist-num">4</span></div>
        <div class="dist-row"><span class="dist-name">VR</span><span class="dist-bar"><i style="width:${((10 / 26) * 100).toFixed(1)}%"></i></span><span class="dist-num">10</span></div>
        <div class="dist-row"><span class="dist-name">XR</span><span class="dist-bar"><i style="width:${((12 / 26) * 100).toFixed(1)}%"></i></span><span class="dist-num">12</span></div>
        <p class="muted" style="margin:14px 0 0">桌面端只能看截图/提示，不适合放在主库第一屏；独立入口 + 设备提示更合适。</p>
      </div>
    </div>

    <details class="more">
      <summary>展开课程 129 条完整清单</summary>
      <div class="inner">${rowsCourse}</div>
    </details>
    <details class="more">
      <summary>展开 XR 26 条完整清单</summary>
      <div class="inner">${rowsXr}</div>
    </details>
  </section>

  <section class="panel" id="keep">
    <div class="panel-head">
      <div>
        <div class="badge green">D · 主库保留 690</div>
        <h2>瘦身后仍然是一个完整的 Three.js 参考库</h2>
        <p class="desc">690 条里，官方 450 条仍是 API 全景；第三方 238 条保留城市/地图/飞线/雷达等差异化内容；另有 2 条专题。WebGPU 仍保留 133 条（213 条减去 78 条镜像、2 条工具页）。</p>
      </div>
    </div>
    <div class="grid2">
      <div class="card dist">
        <h3>保留主库 · 分类分布</h3>
        ${catRows}
      </div>
      <div class="card dist">
        <h3>保留主库 · 来源分布</h3>
        ${sourceRows}
        <p class="muted" style="margin:14px 0 0">官方与第三方比例约 65% / 35%。删掉的主要是官方镜像/工具页，不是第三方差异化内容。</p>
      </div>
    </div>
    <p class="note">完整保留清单 = <code>three.json</code> 减去 A1/A2/B/C；本报告不逐条展开 690 条，避免清单噪音。需要机器可读版本时用右上角“导出 CSV”。</p>
  </section>

  <section class="panel" id="plan">
    <div class="panel-head">
      <div>
        <h2>执行方案</h2>
        <p class="desc">建议先做“数据标记 + 列表分区”，确认无回归后再物理删除组件与资产；任何一步都可 git revert。</p>
      </div>
    </div>
    <div class="plan">
      <div class="item"><div><h4>数据层：先标记，不急着删文件</h4><p><code>three.json</code> 删除 A1/A2/B 共 126 条；C 的 155 条加 <code>section: 'course' | 'xr'</code>。组件与资产先留在 git，避免一次性不可逆。</p></div></div>
      <div class="item"><div><h4>清单层：同步 manifest 与计数</h4><p><code>three-manifest.ts</code> 同步删除/加字段；跑 <code>node scripts/gen-chart-counts.mjs</code> 更新首页计数；<code>three-data.test.ts</code> 的 id 集合断言会兜底漂移。</p></div></div>
      <div class="item"><div><h4>列表层：主库 / 课程 / XR 三个入口</h4><p>API 默认 <code>section=example</code>；列表页加三个 tab 或侧栏分组；课程与 XR 显示设备/教学提示，不占主库分页。</p></div></div>
      <div class="item"><div><h4>资产层：按引用裁剪，不整目录删</h4><p>先保留全部 <code>public/</code> 资产，确认组件无引用后再按引用清单清理；three 资产约 635 MB，独占贴图/模型才是体积大头。</p></div></div>
      <div class="item"><div><h4>验证：typecheck / 单测 / build / smoke / sweep</h4><p>重点跑 <code>three-data.test.ts</code>、<code>charts-data.test.ts</code>、<code>pnpm build</code>、<code>pnpm test:smoke</code>；再用 <code>sweep-three.mjs</code> 抽查保留条目，确认无 404/外链/黑屏。</p></div></div>
    </div>
  </section>

  <section class="panel" id="method">
    <div class="card method">
      <h2 style="margin:0 0 6px;font-size:20px;letter-spacing:-.03em">排查方法</h2>
      <p class="muted" style="margin:0">四层信号，避免只看标题误判：</p>
      <ul>
        <li><b>唯一性</b>：971 条 id / 标题全量比对；组件文件按 <code>{id}.vue</code> 尾匹配，971/971 命中。</li>
        <li><b>代码精确重复</b>：归一化去注释/空白/大小写后 md5 分组，0 组。</li>
        <li><b>代码近似重复</b>：归一化行集合 Jaccard ≥ 0.72，得到 38 簇 / 78 条；29 簇为 WebGL↔WebGPU，9 簇为同效果微变体。</li>
        <li><b>封面完全重复</b>：md5 分组，仅 7 组 / 19 条，多为官方同场景或 XR 系列，不构成额外重复。</li>
        <li><b>来源与题材</b>：按组件目录还原 6 个来源；再按标题/标签人工归并同题材家族（雪、火焰、围栏、雷达、波纹、GSAP、终末地等）。</li>
      </ul>
      <p class="muted" style="margin:14px 0 0">可复现：<code>node scripts/audit-three-duplicates.mjs</code>（四层信号）、<code>node scripts/audit-three-dup-pairs.mjs idA idB</code>（逐对 diff）。本报告数字由 <code>scripts/gen-three-prune-report.mjs</code> 断言锁定，数据漂移会直接失败。</p>
    </div>
  </section>

  <footer>
    <span>html5-dataviz · Three.js prune audit · 2026-12-02</span>
    <span>971 条全量 · 确认下架 106 · 建议合并 20 · 单独分区 155 · 主库保留 690</span>
  </footer>
</div>

<script>
  // 主题：跟随上次选择，默认浅色；不依赖任何外部资源
  const root = document.documentElement
  const themeBtn = document.getElementById('themeBtn')
  const saved = localStorage.getItem('three-prune-theme')
  if (saved === 'dark') root.dataset.theme = 'dark'
  const syncTheme = () => {
    const dark = root.dataset.theme === 'dark'
    themeBtn.textContent = dark ? '浅色' : '深色'
  }
  syncTheme()
  themeBtn.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'
    localStorage.setItem('three-prune-theme', root.dataset.theme)
    syncTheme()
  })

  // 搜索：过滤所有表格行，并同步“剩余条数”
  const q = document.getElementById('q')
  const qcount = document.getElementById('qcount')
  const rows = Array.from(document.querySelectorAll('tbody tr'))
  const total = rows.length
  const apply = () => {
    const kw = q.value.trim().toLowerCase()
    let visible = 0
    for (const tr of rows) {
      const hit = !kw || (tr.dataset.search || '').toLowerCase().includes(kw)
      tr.style.display = hit ? '' : 'none'
      if (hit) visible++
    }
    qcount.textContent = kw ? '匹配 ' + visible + ' / ' + total + ' 条' : '共 ' + total + ' 条清单'
  }
  q.addEventListener('input', apply)
  apply()

  // 导出 CSV：把 A/B/C 清单拉平，带 BOM 方便 Excel 打开中文
  const csvRows = [
    ['bucket', 'id', 'title', 'category', 'source', 'action', 'target', 'reason'],
    ...${JSON.stringify(
      [
        ...A1.map((r) => ['A1-webgpu-mirror', r.id, r.title, r.category, r.sourceLabel, '下架', r.mirror, 'WebGPU 镜像；WebGL 原版保留']),
        ...A2.map((r) => ['A2-tool', r.id, r.title, r.category, r.sourceLabel, '下架', '', r.reason]),
        ...B.map((r) => ['B-merge', r.id, r.title, r.category, r.sourceLabel, '合并', r.keep, r.reason]),
        ...C.map((r) => [r.section === 'course' ? 'C-course' : 'C-xr', r.id, r.title, r.category, r.sourceLabel, '单独分区', r.section, '保留，列表独立入口']),
      ].map((row) => row.map((v) => String(v ?? '').replaceAll('"', '""')).map((v) => '"' + v + '"').join(','))
    )},
  ]
  const csv = '\\uFEFF' + csvRows.join('\\r\\n')
  document.getElementById('csvBtn').addEventListener('click', () => {
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'three-prune-list-2026-12-02.csv'
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  })
</script>
</body>
</html>`

writeFileSync(OUT_HTML, html)
console.log('written', OUT_HTML, html.length, 'chars')

// ── CSV：与页面导出同一口径，方便脚本消费 ────────────────────────────────────
const csvEscape = (v) => '"' + String(v ?? '').replaceAll('"', '""') + '"'
const csvRows = [
  ['bucket', 'id', 'title', 'category', 'source', 'action', 'target', 'reason'],
  ...A1.map((r) => ['A1-webgpu-mirror', r.id, r.title, r.category, r.sourceLabel, '下架', r.mirror, 'WebGPU 镜像；WebGL 原版保留']),
  ...A2.map((r) => ['A2-tool', r.id, r.title, r.category, r.sourceLabel, '下架', '', r.reason]),
  ...B.map((r) => ['B-merge', r.id, r.title, r.category, r.sourceLabel, '合并', r.keep, r.reason]),
  ...C.map((r) => [r.section === 'course' ? 'C-course' : 'C-xr', r.id, r.title, r.category, r.sourceLabel, '单独分区', r.section, '保留，列表独立入口']),
]
writeFileSync(OUT_CSV, '\uFEFF' + csvRows.map((row) => row.map(csvEscape).join(',')).join('\r\n'))
console.log('written', OUT_CSV)
console.log(actual, 'afterCutsTotal', afterCutsTotal)
