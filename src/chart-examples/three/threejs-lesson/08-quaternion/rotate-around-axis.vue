<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[1, 2, 4]"
    @ready="onReady"
    @before-dispose="onBeforeDispose"
  />
</template>

<script setup lang="ts">
import * as THREE from 'three'
import { GUI } from 'lil-gui'
import ExampleScene from '../../ExampleScene.vue'

// 原四课（rotate01~04）演示同一道题——点 A 绕单位轴 u 连续旋转——的四种数学实现，
// 场景（转轴线/灰坐标系/渐隐轨迹）逐字节同构，仅 B 点计算式不同——合并为四法切换。
const METHODS = [
  { key: 'rodrigues', label: '01 罗德里格斯公式', A: new THREE.Vector3(0.75, 0.1, 0.1) },
  { key: 'matrix', label: '02 旋转矩阵', A: new THREE.Vector3(0.75, 0.4, 0.4) },
  { key: 'plane', label: '03 坐标面约简', A: new THREE.Vector3(0.75, 0.4, 0.4) },
  { key: 'quaternion', label: '04 四元数 API', A: new THREE.Vector3(0.75, 0.4, 0.4) },
]
const u = new THREE.Vector3(1, 1, 1).normalize()
const TRACK_POINT_NUM = 20

let ctx: any = null
let gui: GUI | null = null
let group: THREE.Group | null = null
let tick: (() => void) | null = null

function destroyGroup() {
  if (!group) return
  ctx?.scene.remove(group)
  group.traverse((obj: any) => {
    obj.geometry?.dispose?.()
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
    mats.forEach((m: any) => m?.dispose?.())
  })
  group = null
}

function build(methodKey: string) {
  if (!ctx) return
  destroyGroup()
  group = new THREE.Group()
  const method = METHODS.find((m) => m.key === methodKey) ?? METHODS[0]
  const A = method.A

  /* u 轴（绿→黄渐变线） */
  const lineGeo = new THREE.BufferGeometry()
  lineGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, u.x, u.y, u.z], 3))
  lineGeo.setAttribute('color', new THREE.Float32BufferAttribute([0, 1, 0, 1, 1, 0], 3))
  group.add(new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ vertexColors: true })))

  /* 灰色坐标系 */
  const axes = new THREE.AxesHelper(1)
  const axesColor = new THREE.Color(0x666666)
  axes.setColors(axesColor, axesColor, axesColor)
  group.add(axes)

  /* 绕 u 旋转的渐隐轨迹 */
  const points = [A.x, A.y, A.z]
  const trackGeo = new THREE.BufferGeometry()
  const trackColors: number[] = []
  for (let i = 0; i < TRACK_POINT_NUM; i++) {
    const n = i / TRACK_POINT_NUM
    trackColors.push(1, n, 0)
  }
  trackGeo.setAttribute('color', new THREE.Float32BufferAttribute(trackColors, 3))
  group.add(new THREE.Line(trackGeo, new THREE.LineBasicMaterial({ vertexColors: true })))
  ctx.scene.add(group)

  /* 四种 B 点计算式 */
  let computeB: (theta: number) => THREE.Vector3
  if (method.key === 'rodrigues') {
    // 罗德里格斯旋转公式：B = OP + PA·cosθ + u×A·sinθ
    const OP = u.clone().multiplyScalar(A.dot(u))
    const PA = A.clone().sub(OP)
    const uxA = u.clone().cross(A)
    computeB = (theta) => {
      const c = Math.cos(theta)
      const s = Math.sin(theta)
      return OP.clone().add(PA.clone().multiplyScalar(c)).add(uxA.clone().multiplyScalar(s))
    }
  } else if (method.key === 'matrix') {
    // 绕任意轴的旋转矩阵（轴为归一化 (x,y,z)）
    computeB = (theta) => {
      const c = Math.cos(theta)
      const s = Math.sin(theta)
      const { x, y, z } = u
      const n = 1 - c
      const rotateMatrix = new THREE.Matrix3().set(
        x * x * n + c, x * y * n - z * s, x * z * n + y * s,
        x * y * n + z * s, y * y * n + c, y * z * n - x * s,
        x * z * n - y * s, y * z * n + x * s, z * z * n + c
      )
      return A.clone().applyMatrix3(rotateMatrix)
    }
  } else if (method.key === 'plane') {
    // 坐标面约简：先把 u 转到 z 轴（Mx·My），绕 z 转 θ，再变换回去（Ni = (My·Mx)ᵀ）
    const alpha = Math.atan2(u.z, u.y)
    const ca = Math.cos(alpha)
    const sa = Math.sin(alpha)
    const Mx = new THREE.Matrix3().set(1, 0, 0, 0, ca, -sa, 0, sa, ca)
    const u1 = u.clone().applyMatrix3(Mx)
    const beta = -Math.atan2(u1.x, u1.z)
    const cb = Math.cos(beta)
    const sb = Math.sin(beta)
    const My = new THREE.Matrix3().set(cb, 0, sb, 0, 1, 0, -sb, 0, cb)
    const N = new THREE.Matrix3().multiplyMatrices(My, Mx)
    const Ni = N.clone().transpose()
    computeB = (theta) => {
      const c = Math.cos(theta)
      const s = Math.sin(theta)
      const M = new THREE.Matrix3().set(c, -s, 0, s, c, 0, 0, 0, 1)
      const rotateMatrix = Ni.clone().multiply(M).multiply(N)
      return A.clone().applyMatrix3(rotateMatrix)
    }
  } else {
    // 四元数 API：Quaternion.setFromAxisAngle(u, θ)
    computeB = (theta) => {
      const quaternion = new THREE.Quaternion().setFromAxisAngle(u, theta)
      return A.clone().applyQuaternion(quaternion)
    }
  }

  /* 连续旋转 + 轨迹更新 */
  const t0 = Date.now()
  tick = () => {
    const theta = (Date.now() - t0) * 0.006
    const B = computeB(theta)
    // 过滤极小距离点
    if (new THREE.Vector3(points[0], points[1], points[2]).sub(B).lengthSq() < 0.001) return
    points.unshift(B.x, B.y, B.z)
    const pointsLen = points.length
    if (pointsLen / 3 > TRACK_POINT_NUM) {
      points.splice(pointsLen - 4, pointsLen - 1)
    }
    trackGeo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  }
}

function onReady(c: any) {
  ctx = c
  const params = { 解法: METHODS[0].key }
  gui = new GUI()
  gui
    .add(params, '解法', Object.fromEntries(METHODS.map((m) => [m.label, m.key])))
    .name('切换解法')
    .onChange(build)
  build(params.解法)
  ctx.addUpdateCallback(() => tick?.())
}

function onBeforeDispose() {
  gui?.destroy()
  gui = null
  tick = null
  destroyGroup()
  ctx = null
}
</script>
