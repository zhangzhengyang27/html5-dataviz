<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 12, 16]"
    :camera-look-at="[0, 2, 0]"
    :camera-options="{ fov: 42, near: 0.1, far: 60 }"
    :clear-color="0x03060d"
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="ISOLINE"
        title="等高线 · 地形切片"
        note="把高度场按 8 个层级切开，等高线沿山体表面环绕；可切换实体地形对照。"
        :stats="[
          { label: '层级', value: 8 },
          { label: '网格', value: '100 × 80' },
        ]"
      />
    </template>
  </ExampleScene>
</template>

<script setup lang="ts">
import { onUnmounted } from 'vue'
import * as THREE from 'three'
import ExampleScene from '@three-examples/ExampleScene.vue'
import SceneHud from '@three-examples/shared/SceneHud.vue'
import { addDustField, addStudioFloor } from '@three-examples/shared/lab'
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js'

let gui: GUI | null = null

const WIDTH = 30
const DEPTH = 24

/** 由多个高斯山包叠加出地形高度，边界处压低以避免出现硬切边。 */
function heightAt(x: number, y: number) {
  const peaks = [
    { x: -7, y: 2, amp: 3.2, spread: 5.2 },
    { x: 5, y: -3, amp: 2.6, spread: 4.1 },
    { x: 8, y: 6, amp: 1.5, spread: 3.2 },
  ]
  let h = 0.15
  for (const peak of peaks) {
    const dx = x - peak.x
    const dy = y - peak.y
    h += peak.amp * Math.exp(-(dx * dx + dy * dy) / (2 * peak.spread * peak.spread))
  }
  return h * Math.max(0, 1 - Math.pow(Math.abs(x) / (WIDTH * 0.62), 3))
}

function buildTerrain() {
  const geometry = new THREE.PlaneGeometry(WIDTH, DEPTH, 100, 80)
  const position = geometry.attributes.position
  const colors = new Float32Array(position.count * 3)
  const color = new THREE.Color()
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    const y = position.getY(i)
    const h = heightAt(x, y)
    position.setZ(i, h)
    const t = Math.min(1, h / 3.6)
    color.setHSL(0.56 - t * 0.45, 0.65, 0.18 + t * 0.18)
    colors[i * 3] = color.r
    colors[i * 3 + 1] = color.g
    colors[i * 3 + 2] = color.b
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry
}

/**
 * 对规则网格做 marching squares，只保留每个单元与等高线的两个交点，
 * 形成无厚度的线段；四交点歧义情况直接分成两段，视觉上足够稳定。
 */
function buildContours(levels: number[]) {
  const nx = 100
  const ny = 80
  const positions: number[] = []
  const colors: number[] = []
  const color = new THREE.Color()
  for (const level of levels) {
    for (let iy = 0; iy < ny; iy++) {
      for (let ix = 0; ix < nx; ix++) {
        const x0 = -WIDTH / 2 + (ix / nx) * WIDTH
        const x1 = -WIDTH / 2 + ((ix + 1) / nx) * WIDTH
        const y0 = -DEPTH / 2 + (iy / ny) * DEPTH
        const y1 = -DEPTH / 2 + ((iy + 1) / ny) * DEPTH
        const h00 = heightAt(x0, y0)
        const h10 = heightAt(x1, y0)
        const h11 = heightAt(x1, y1)
        const h01 = heightAt(x0, y1)
        const points: Array<[number, number]> = []
        const corners: Array<[number, number, number, number, number]> = [
          [x0, y0, h00, x1, y0, h10],
          [x1, y0, h10, x1, y1, h11],
          [x1, y1, h11, x0, y1, h01],
          [x0, y1, h01, x0, y0, h00],
        ]
        for (const [ax, ay, ah, bx, by, bh] of corners) {
          if ((ah >= level) !== (bh >= level)) {
            const t = (level - ah) / (bh - ah || 1e-6)
            points.push([ax + (bx - ax) * t, ay + (by - ay) * t])
          }
        }
        if (points.length < 2) continue
        const pairs = points.length === 2 ? [points] : [[points[0], points[1]], [points[2], points[3]]]
        const levelT = (level - 0.2) / 3.6
        color.setHSL(0.56 - levelT * 0.42, 0.75, 0.5)
        for (const [p0, p1] of pairs) {
          if (!p0 || !p1) continue
          positions.push(p0[0], p0[1], level, p1[0], p1[1], level)
          colors.push(color.r, color.g, color.b, color.r, color.g, color.b)
        }
      }
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  return geometry
}

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x03060d)
  scene.fog = new THREE.Fog(0x03060d, 24, 56)
  if (controls) {
    controls.target.set(0, 2, 0)
    controls.enableDamping = true
    controls.update()
  }

  scene.add(new THREE.AmbientLight(0x8fa4d6, 0.55))
  const keyLight = new THREE.DirectionalLight(0xfff4df, 3.2)
  keyLight.position.set(8, 16, 10)
  scene.add(keyLight)
  const rimLight = new THREE.DirectionalLight(0x4f83ff, 2.2)
  rimLight.position.set(-10, 6, -12)
  scene.add(rimLight)

  addStudioFloor(scene, { y: -0.5, size: 42, color: 0x06101a, gridColor: 0x173e54 })
  addDustField(scene, { count: 300, radius: 24, color: 0x4f83ff, size: 0.04, opacity: 0.3 })

  const group = new THREE.Group()
  scene.add(group)

  const terrainGeometry = buildTerrain()
  const terrain = new THREE.Mesh(
    terrainGeometry,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.72,
      metalness: 0.1,
      flatShading: true,
    })
  )
  terrain.rotation.x = -Math.PI / 2
  terrain.position.y = 0.2
  group.add(terrain)

  const contourGeometry = buildContours([1.2, 1.6, 2.0, 2.4, 2.8, 3.2, 3.6, 4.0])
  const contours = new THREE.LineSegments(
    contourGeometry,
    new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    })
  )
  contours.rotation.x = -Math.PI / 2
  contours.position.y = 0.24
  group.add(contours)

  const params = { spin: 0.12, showSurface: true, showContours: true }
  gui = new GUI({ title: '等高线' })
  gui.add(params, 'spin', 0, 0.6, 0.02).name('旋转速度')
  gui.add(params, 'showSurface').name('实体地形').onChange((value: boolean) => {
    terrain.visible = value
  })
  gui.add(params, 'showContours').name('等高线').onChange((value: boolean) => {
    contours.visible = value
  })

  ctx.addUpdateCallback((delta: number) => {
    group.rotation.y += delta * params.spin
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
