<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 3.2, 9]"
    :camera-look-at="[0, 3, 0]"
    :camera-options="{ fov: 42, near: 0.1, far: 60 }"
    :clear-color="0x03060c"
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="MESH SURFACE"
        title="曲面采样 · 粒子马"
        note="用 MeshSurfaceSampler 在 OBJ 表面均匀采样 2.2 万个点，保留下马的轮廓，同时叠加低透明线框作为结构参考。"
        :stats="[
          { label: '采样点', value: '22,000' },
          { label: '来源', value: 'OBJ' },
        ]"
      />
    </template>
  </ExampleScene>
</template>

<script setup lang="ts">
import { onUnmounted } from 'vue'
import * as THREE from 'three'
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js'
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js'
import ExampleScene from '@three-examples/ExampleScene.vue'
import SceneHud from '@three-examples/shared/SceneHud.vue'
import { addDustField, addStudioFloor } from '@three-examples/shared/lab'
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js'

let gui: GUI | null = null

const props = defineProps({
  example: {
    type: Object,
    default: () => ({}),
  },
})

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x03060c)
  scene.fog = new THREE.Fog(0x03060c, 12, 34)
  controls.target.set(0, 3, 0)
  controls.enableDamping = true
  controls.update()

  addStudioFloor(scene, { y: 0, size: 30, color: 0x050b16, gridColor: 0x164e63, gridOpacity: 0.28 })
  addDustField(scene, { count: 600, radius: 18, color: 0x93c5fd, size: 0.03, opacity: 0.26 })

  scene.add(new THREE.AmbientLight(0x2b3b52, 1.5))

  const holder = new THREE.Group()
  scene.add(holder)

  const loader = new OBJLoader()
  const snow = new THREE.TextureLoader().load(
    '/external-examples/3d-file-server/images/channels/snow.png'
  )
  snow.colorSpace = THREE.SRGBColorSpace

  let points: THREE.Points | null = null
  let ghost: THREE.Object3D | null = null

  loader.load(
    props.example?.globals?.FILE_HOST + 'files/model/z2586300277.obj',
    (object) => {
      const model = object
      const box = new THREE.Box3().setFromObject(model)
      const size = box.getSize(new THREE.Vector3())
      const scale = 7 / Math.max(size.x, size.y, size.z, 0.001)
      model.scale.setScalar(scale)
      model.updateMatrixWorld(true)

      const box2 = new THREE.Box3().setFromObject(model)
      const center = box2.getCenter(new THREE.Vector3())
      model.position.x -= center.x
      model.position.z -= center.z
      model.position.y -= box2.min.y

      const meshes: THREE.Mesh[] = []
      model.traverse((child: any) => {
        if (child.isMesh) {
          meshes.push(child)
          const source = Array.isArray(child.material) ? child.material : [child.material]
          source.forEach((material: THREE.Material) => material.dispose())
          child.material = new THREE.MeshBasicMaterial({
            color: 0x1e3a8a,
            wireframe: true,
            transparent: true,
            opacity: 0.035,
            depthWrite: false,
          })
        }
      })
      ghost = model
      model.visible = false
      holder.add(model)
      holder.updateMatrixWorld(true)

      const sampleCount = 22000
      const perMesh = Math.max(1, Math.floor(sampleCount / Math.max(meshes.length, 1)))
      const positions = new Float32Array(perMesh * meshes.length * 3)
      const colors = new Float32Array(perMesh * meshes.length * 3)
      const low = new THREE.Color(0x1d4ed8)
      const high = new THREE.Color(0x67e8f9)
      const temp = new THREE.Vector3()
      let cursor = 0

      meshes.forEach((mesh) => {
        const sampler = new MeshSurfaceSampler(mesh).build()
        for (let i = 0; i < perMesh; i++) {
          sampler.sample(temp)
          mesh.localToWorld(temp)
          holder.worldToLocal(temp)
          positions[cursor] = temp.x
          positions[cursor + 1] = temp.y
          positions[cursor + 2] = temp.z
          const t = THREE.MathUtils.clamp(temp.y / 7, 0, 1)
          const color = low.clone().lerp(high, t)
          colors[cursor] = color.r
          colors[cursor + 1] = color.g
          colors[cursor + 2] = color.b
          cursor += 3
        }
      })

      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
      points = new THREE.Points(
        geometry,
        new THREE.PointsMaterial({
          size: 0.13,
          map: snow,
          vertexColors: true,
          transparent: true,
          opacity: 0.9,
          alphaTest: 0.04,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      )
      holder.add(points)
    },
    undefined,
    () => {
      console.warn('[z2586300277Particle] OBJ 加载失败')
    }
  )

  const params = { spin: 0.18, size: 0.13, glow: 0.95, ghost: false }
  gui = new GUI({ title: '粒子马' })
  gui.add(params, 'spin', 0, 0.8, 0.01).name('自转速度')
  gui.add(params, 'size', 0.01, 0.14, 0.001).name('点大小').onChange((value: number) => {
    if (points) (points.material as THREE.PointsMaterial).size = value
  })
  gui.add(params, 'glow', 0, 1, 0.01).name('粒子透明度').onChange((value: number) => {
    if (points) (points.material as THREE.PointsMaterial).opacity = value
  })
  gui.add(params, 'ghost').name('线框参考').onChange((value: boolean) => {
    if (ghost) ghost.visible = value
  })

  ctx.addUpdateCallback((delta: number) => {
    holder.rotation.y += delta * params.spin
    if (points) {
      ;(points.material as THREE.PointsMaterial).size = params.size
    }
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
