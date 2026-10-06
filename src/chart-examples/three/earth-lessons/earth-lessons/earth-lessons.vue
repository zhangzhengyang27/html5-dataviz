<template>
  <ExampleScene
    camera="orthographic"
    :camera-options="{ size: 120 }"
    :camera-position="[-102, 205, -342]"
    :camera-look-at="[0, 0, 0]"
    :clear-color="0xb9d3ff"
    :enable-controls="true"
    @ready="onReady"
    @before-dispose="onBeforeDispose"
  />
</template>

<script setup lang="ts">
import * as THREE from 'three'
import { GUI } from 'lil-gui'
import ExampleScene from '../../ExampleScene.vue'
import { pushEarthLessonsBaseUrl, popEarthLessonsBaseUrl } from './useEarthLessonsBaseUrl'

// 六门课的壳组件原本逐字节同构，仅 baseUrl 与自转速度两个差异点——合并为课程切换。
// 课程 JS 模块已从 public 迁入 ./lessons/<key>/（2026-10-06）：裸导入 'three' 只有走
// vite 构建才能解析（public 原生 ESM 直载会在运行时报 Failed to resolve module
// specifier），迁入后与站内共用同一个 three 实例；贴图/JSON 数据仍留在
// public/external-examples/earth-lessons/<key>/，相对路径由 useEarthLessonsBaseUrl
// 的 TextureLoader/FileLoader 补丁解析到当前课程目录。
const LESSONS = [
  { key: '05-country-borders', label: '球面国家边界线', speed: 0.001 },
  { key: '09-railway-lines', label: '铁路线数据可视化', speed: 0.001 },
  { key: '11-airports', label: '全球机场标注', speed: 0.004 },
  { key: '13-hotnews', label: '新闻热点标注', speed: 0.004 },
  { key: '22-gdp-color', label: '国家 GDP 颜色可视化', speed: 0.004 },
  { key: '23-land-grid', label: '地球陆地网格点阵', speed: 0.004 },
]

let ctx: any = null
let gui: GUI | null = null
let earth: any = null
let rotationSpeed = LESSONS[0].speed
let switchToken = 0
let baseUrlPushed = false

function disposeEarth() {
  if (!earth) return
  ctx?.scene.remove(earth)
  earth.traverse((obj: any) => {
    obj.geometry?.dispose?.()
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
    mats.forEach((m: any) => m?.dispose?.())
  })
  earth = null
}

async function switchLesson(key: string) {
  const lesson = LESSONS.find((l) => l.key === key) ?? LESSONS[0]
  const token = ++switchToken
  disposeEarth()
  if (baseUrlPushed) popEarthLessonsBaseUrl()
  pushEarthLessonsBaseUrl(`/external-examples/earth-lessons/${lesson.key}/`)
  baseUrlPushed = true
  rotationSpeed = lesson.speed
  const lessonKey = lesson.key // 简单标识符：vite 按静态前缀展开成逐课异步 chunk
  const mod = await import(`../lessons/${lessonKey}/earth.js`)
  if (token !== switchToken || !ctx) return // 快速切换/卸载竞态：过期结果直接丢弃
  earth = mod.earth
  ctx.scene.add(earth)
}

function onReady(c: { scene: THREE.Scene; addUpdateCallback(fn: () => void): void }) {
  ctx = c
  const params = { 课程: LESSONS[0].key }
  gui = new GUI()
  gui
    .add(params, '课程', Object.fromEntries(LESSONS.map((l) => [l.label, l.key])))
    .name('切换课程')
    .onChange(switchLesson)
  switchLesson(params.课程)
  ctx.addUpdateCallback(() => {
    if (earth) earth.rotation.y += rotationSpeed
  })
}

function onBeforeDispose() {
  switchToken++
  gui?.destroy()
  gui = null
  disposeEarth()
  if (baseUrlPushed) {
    popEarthLessonsBaseUrl()
    baseUrlPushed = false
  }
  ctx = null
}
</script>
