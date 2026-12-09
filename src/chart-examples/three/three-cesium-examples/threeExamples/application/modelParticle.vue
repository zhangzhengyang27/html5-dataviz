<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 4.2, 11]"
    :camera-look-at="[0, 3, 0]"
    :camera-options="{ fov: 42, near: 0.1, far: 65 }"
    :clear-color="0x03060c"
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="MODEL PARTICLE"
        title="东京模型 · 点云重建"
        note="LittlestTokyo 的每个网格按面均匀采样，重新拼成 2.4 万点的点云；原模型降为淡线框，保留体块关系。"
        :stats="[
          { label: '采样点', value: '24,000' },
          { label: '来源', value: 'GLB + Draco' },
        ]"
      />
    </template>
  </ExampleScene>
</template>

<script setup lang="ts">
import { onUnmounted } from 'vue'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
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
  scene.fog = new THREE.Fog(0x03060c, 13, 36)
  controls.target.set(0, 3, 0)
  controls.enableDamping = true
  controls.update()

  addStudioFloor(scene, { y: 0, size: 34, color: 0x050b16, gridColor: 0x164e63, gridOpacity: 0.28 })
  addDustField(scene, { count: 650, radius: 18, color: 0x93c5fd, size: 0.028, opacity: 0.26 })
  scene.add(new THREE.AmbientLight(0x27364c, 1.6))

  const holder = new THREE.Group()
  scene.add(holder)

  let points: THREE.Points | null = null
  let ghost: THREE.Object3D | null = null
  const loader = new GLTFLoader()
  loader.setDRACOLoader(new DRACOLoader().setDecoderPath(props.example?.globals?.FILE_HOST + 'js/three/draco/'))

  loader.load(
    props.example?.globals?.FILE_HOST + '/files/model/LittlestTokyo.glb',
    (gltf) => {
      const model = gltf.scene
      const box = new THREE.Box3().setFromObject(model)
      const size = box.getSize(new THREE.Vector3())
      const scale = 6.4 / Math.max(size.x, size.y, size.z, 0.001)
      model.scale.setScalar(scale)
      model.updateMatrixWorld(true)

      const box2 = new THREE.Box3().setFromObject(model)
      const center = box2.getCenter(new THREE.Vector3())
      model.position.x -= center.x
      model.position.z -= center.z
      model.position.y -= box2.min.y
      ghost = model
      model.visible = false
      holder.add(model)
      holder.updateMatrixWorld(true)

      const meshes: THREE.Mesh[] = []
      model.traverse((child: any) => {
        if (!child.isMesh) return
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
      })

      const samples: THREE.Vector3[] = []
      const perMesh = Math.max(50, Math.floor(24000 / Math.max(meshes.length, 1)))
      meshes.forEach((mesh) => {
        const sampler = new MeshSurfaceSampler(mesh).build()
        const temp = new THREE.Vector3()
        for (let i = 0; i < perMesh; i++) {
          sampler.sample(temp)
          mesh.localToWorld(temp)
          holder.worldToLocal(temp)
          samples.push(temp.clone())
        }
      })

      const positions = new Float32Array(samples.length * 3)
      const colors = new Float32Array(samples.length * 3)
      const low = new THREE.Color(0x1d4ed8)
      const high = new THREE.Color(0xfbbf24)
      samples.forEach((position, index) => {
        positions[index * 3] = position.x
        positions[index * 3 + 1] = position.y
        positions[index * 3 + 2] = position.z
        const t = THREE.MathUtils.clamp(position.y / 6.4, 0, 1)
        const color = low.clone().lerp(high, t)
        colors[index * 3] = color.r
        colors[index * 3 + 1] = color.g
        colors[index * 3 + 2] = color.b
      })

      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
      const snow = new THREE.TextureLoader().load(props.example?.globals?.HOST + 'files/images/snow.png')
      snow.colorSpace = THREE.SRGBColorSpace
      points = new THREE.Points(
        geometry,
        new THREE.PointsMaterial({
          size: 0.11,
          map: snow,
          vertexColors: true,
          transparent: true,
          opacity: 0.92,
          alphaTest: 0.04,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        })
      )
      holder.add(points)
    },
    undefined,
    () => console.warn('[modelParticle] GLB 加载失败')
  )

  const params = { spin: 0.2, size: 0.11, ghost: false, running: true }
  gui = new GUI({ title: '东京点云' })
  gui.add(params, 'spin', 0, 0.8, 0.01).name('自转')
  gui.add(params, 'size', 0.01, 0.13, 0.001).name('点大小').onChange((value: number) => {
    if (points) (points.material as THREE.PointsMaterial).size = value
  })
  gui.add(params, 'ghost').name('线框模型').onChange((value: boolean) => {
    if (ghost) ghost.visible = value
  })
  gui.add(params, 'running').name('自动旋转')

  ctx.addUpdateCallback((delta: number) => {
    if (!params.running) return
    holder.rotation.y += delta * params.spin
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>