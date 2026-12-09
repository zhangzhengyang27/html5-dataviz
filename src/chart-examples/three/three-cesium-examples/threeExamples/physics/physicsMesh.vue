<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 8, 16]"
    :camera-look-at="[0, 2, 0]"
    :camera-options="{ fov: 42, near: 0.1, far: 60 }"
    :clear-color="0x04060b"
    shadow-map
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="PHYSICS MESH"
        title="物理刚体 · 碰撞箱"
        note="cannon-es 负责碰撞，Three.js 只同步位置与旋转；中央转杆持续把刚体扫向外圈。"
        :stats="[
          { label: '刚体', value: 24 },
          { label: '重力', value: '9.8' },
        ]"
      />
    </template>
  </ExampleScene>
</template>

<script setup lang="ts">
import { onUnmounted } from 'vue'
import * as THREE from 'three'
import * as CANNON from 'cannon-es'
import ExampleScene from '@three-examples/ExampleScene.vue'
import SceneHud from '@three-examples/shared/SceneHud.vue'
import { addDustField, addStudioFloor } from '@three-examples/shared/lab'
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js'

let gui: GUI | null = null

/** 固定种子的随机数，保证每次打开页面的落点与画面可复现。 */
function seededRandom(seed: number) {
  let value = seed
  return () => {
    value = (value * 1664525 + 1013904223) % 4294967296
    return value / 4294967296
  }
}

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x04060b)
  scene.fog = new THREE.Fog(0x04060b, 20, 46)
  if (controls) {
    controls.target.set(0, 2, 0)
    controls.enableDamping = true
    controls.update()
  }

  scene.add(new THREE.AmbientLight(0x9fb4d8, 0.5))
  const keyLight = new THREE.DirectionalLight(0xfff1dc, 3.2)
  keyLight.position.set(7, 14, 8)
  keyLight.castShadow = true
  keyLight.shadow.mapSize.set(1024, 1024)
  scene.add(keyLight)
  const rimLight = new THREE.DirectionalLight(0x38bdf8, 2.2)
  rimLight.position.set(-8, 6, -8)
  scene.add(rimLight)

  addStudioFloor(scene, { y: 0, size: 34, color: 0x080b12, gridColor: 0x1b2f3a })
  addDustField(scene, { count: 220, radius: 18, color: 0x7dd3fc, size: 0.03, opacity: 0.25 })

  const world = new CANNON.World({ gravity: new CANNON.Vec3(0, -9.82, 0) })
  world.broadphase = new CANNON.SAPBroadphase(world)
  world.allowSleep = true

  const physicsMaterial = new CANNON.Material({ friction: 0.24, restitution: 0.38 })
  world.addContactMaterial(new CANNON.ContactMaterial(physicsMaterial, physicsMaterial, {
    friction: 0.22,
    restitution: 0.42,
  }))

  const groundBody = new CANNON.Body({ mass: 0, material: physicsMaterial })
  groundBody.addShape(new CANNON.Plane())
  groundBody.quaternion.setFromEuler(-Math.PI / 2, 0, 0)
  world.addBody(groundBody)

  const fenceRadius = 6.6
  const fenceSegments = 18
  const fenceMaterial = new THREE.MeshBasicMaterial({
    color: 0x67e8f9,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  })
  const fence = new THREE.Mesh(
    new THREE.CylinderGeometry(fenceRadius, fenceRadius, 0.65, 64, 1, true),
    fenceMaterial
  )
  fence.position.y = 0.32
  scene.add(fence)

  for (let i = 0; i < fenceSegments; i++) {
    const angle = (i / fenceSegments) * Math.PI * 2
    const wall = new CANNON.Body({ mass: 0, material: physicsMaterial })
    wall.addShape(new CANNON.Box(new CANNON.Vec3(1.25, 0.35, 0.08)))
    wall.position.set(Math.cos(angle) * fenceRadius, 0.35, Math.sin(angle) * fenceRadius)
    wall.quaternion.setFromEuler(0, -angle, 0)
    world.addBody(wall)

    const marker = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.65, 0.08),
      new THREE.MeshBasicMaterial({ color: 0x1f5364, transparent: true, opacity: 0.28 })
    )
    marker.position.set(Math.cos(angle) * fenceRadius, 0.35, Math.sin(angle) * fenceRadius)
    marker.rotation.y = -angle
    scene.add(marker)
  }

  const paddleBody = new CANNON.Body({
    mass: 0,
    type: CANNON.Body.KINEMATIC,
    material: physicsMaterial,
    shape: new CANNON.Box(new CANNON.Vec3(2.4, 0.2, 0.2)),
  })
  paddleBody.position.set(0, 0.58, 0)
  paddleBody.angularVelocity.set(0, 1.6, 0)
  world.addBody(paddleBody)

  const paddleMesh = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 0.4, 0.4),
    new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0e7490, emissiveIntensity: 1.4, metalness: 0.4, roughness: 0.3 })
  )
  scene.add(paddleMesh)

  const random = seededRandom(20261209)
  const palette = [0x67e8f9, 0xa78bfa, 0xf472b6, 0xfacc15, 0x34d399, 0xfb923c]
  const rigidBodies: Array<{ body: CANNON.Body; mesh: THREE.Mesh; start: THREE.Vector3 }> = []

  for (let i = 0; i < 24; i++) {
    const isSphere = i % 3 !== 0
    const radius = 0.3 + random() * 0.22
    const color = palette[i % palette.length]
    const shape = isSphere
      ? new CANNON.Sphere(radius)
      : new CANNON.Box(new CANNON.Vec3(radius * 0.8, radius * 0.8, radius * 0.8))
    const geometry = isSphere
      ? new THREE.SphereGeometry(radius, 24, 16)
      : new THREE.BoxGeometry(radius * 1.6, radius * 1.6, radius * 1.6)
    const mesh = new THREE.Mesh(
      geometry,
      new THREE.MeshStandardMaterial({ color, metalness: 0.35, roughness: 0.3 })
    )
    mesh.castShadow = true
    mesh.receiveShadow = true
    scene.add(mesh)

    const start = new THREE.Vector3(
      (random() - 0.5) * 5.6,
      3.2 + random() * 6.8,
      (random() - 0.5) * 5.6
    )
    const body = new CANNON.Body({
      mass: 0.55 + random() * 0.5,
      shape,
      material: physicsMaterial,
      position: new CANNON.Vec3(start.x, start.y, start.z),
    })
    body.velocity.set((random() - 0.5) * 0.8, 0, (random() - 0.5) * 0.8)
    world.addBody(body)
    rigidBodies.push({ body, mesh, start })
  }

  const params = { gravity: 9.82, paddle: 1.6 }
  gui = new GUI({ title: '物理场' })
  gui.add(params, 'gravity', 0, 18, 0.1).name('重力').onChange((value: number) => {
    world.gravity.set(0, -value, 0)
  })
  gui.add(params, 'paddle', 0, 5, 0.1).name('转杆速度').onChange((value: number) => {
    paddleBody.angularVelocity.set(0, value, 0)
  })
  gui.add({ reset: () => {
    rigidBodies.forEach(({ body, mesh, start }) => {
      body.position.set(start.x, start.y, start.z)
      body.quaternion.set(0, 0, 0, 1)
      body.velocity.set(0, 0, 0)
      body.angularVelocity.set(0, 0, 0)
      body.wakeUp()
      mesh.position.copy(start as any)
    })
  } }, 'reset').name('重新落体')

  ctx.addUpdateCallback((delta: number) => {
    world.step(1 / 60, delta, 3)
    rigidBodies.forEach(({ body, mesh }) => {
      mesh.position.copy(body.position as any)
      mesh.quaternion.copy(body.quaternion as any)
    })
    paddleMesh.position.copy(paddleBody.position as any)
    paddleMesh.quaternion.copy(paddleBody.quaternion as any)
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
