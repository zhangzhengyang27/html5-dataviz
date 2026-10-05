#!/usr/bin/env node
/**
 * 从 three.js 官方仓库（jsdelivr gh 镜像）下载本项目缺失的官方示例模型。
 * 只下载 public/threejs-official 下不存在且 registry 引用的路径；目录型引用
 * （models/pcd/、models/ldraw/officialLibrary/）按官方仓库目录清单展开。
 * 一次性补偿脚本：上游（curio 快照）缺这批模型，官方仓库是它们的真源。
 */
import { existsSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const BASE = 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@dev/examples/'
const PUB = 'public/threejs-official'

// 需要的文件清单（来自失败示例的引用 + pcd 目录展开的官方示例四件套）
const files = [
  'models/collada/elf/elf.dae',
  'models/collada/abb_irb52_7_120.dae',
  'models/collada/stormtrooper/stormtrooper.dae',
  'models/amf/rook.amf',
  'models/kmz/Box.kmz',
  'models/stl/ascii/slotted_disk.stl',
  'models/stl/binary/colored.stl',
  'models/stl/binary/pr2_head_pan.stl',
  'models/stl/binary/pr2_head_tilt.stl',
  // pcd（组件 setPath('models/pcd/') 后按 id load：官方示例的全部引用）
  'models/pcd/ascii/simple.pcd',
  'models/pcd/binary/Zaghetto.pcd',
  'models/pcd/binary/Zaghetto_8bit.pcd',
  'models/pcd/binary_compressed/pcl_logo.pcd',
]

// ldraw：LDrawLoader 加载 _Packed.mpd，其内部引用 officialLibrary/<分类>/<编号>.dat
// ——先下 mpd，dat 由 parse 阶段再拉，无法静态穷举；改从官方仓库 models/ldraw 清单文件取。
// 官方仓库有 examples/models/ldraw/officialLibrary（完整库，~10k 文件）——太大，
// 只下 Packed mpd（自包含），LDrawLoader 对 _Packed 文件不需要外部 dat。
const ldrawMpd = [
  'models/10174-1-ImperialAT-ST-UCS.mpd_Packed.mpd',
  'models/1621-1-LunarMPVVehicle.mpd_Packed.mpd',
  'models/30023-1-Lighthouse.ldr_Packed.mpd',
  'models/30051-1-X-wingFighter-Mini.mpd_Packed.mpd',
  'models/30054-1-AT-ST-Mini.mpd_Packed.mpd',
  'models/4489-1-AT-AT-Mini.mpd_Packed.mpd',
  'models/4494-1-Imperial Shuttle-Mini.mpd_Packed.mpd',
  'models/4838-1-MiniVehicles.mpd_Packed.mpd',
  'models/4915-1-MiniConstruction.mpd_Packed.mpd',
  'models/4918-1-MiniFlyers.mpd_Packed.mpd',
  'models/5935-1-IslandHopper.mpd_Packed.mpd',
  'models/6156-1-WindowBrick.mpd_Packed.mpd',
  'models/6965-1-TIEIntercep_4h4MXk5.mpd_Packed.mpd',
  'models/6966-1-JediStarfighter-Mini.mpd_Packed.mpd',
  'models/7140-1-X-wingFighter.mpd_Packed.mpd',
  'models/889-1-RadarTruck.mpd_Packed.mpd',
  'models/car.ldr_Packed.mpd',
]
files.push(...ldrawMpd)

let ok = 0
let fail = 0
for (const rel of files) {
  const dst = join(PUB, rel)
  if (existsSync(dst)) { ok++; continue }
  const url = BASE + rel.split('/').map(encodeURIComponent).join('/')
  const resp = await fetch(url)
  if (!resp.ok) {
    console.error(`✗ ${resp.status} ${rel}`)
    fail++
    continue
  }
  const buf = Buffer.from(await resp.arrayBuffer())
  mkdirSync(dirname(dst), { recursive: true })
  writeFileSync(dst, buf)
  ok++
  console.log(`✓ ${(buf.size / 1024).toFixed(0)}KB ${rel}`)
}
console.log(`\n完成：新下 ${ok} 失败 ${fail}`)
