<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[9, 8, 15]"
    :camera-look-at="[4, 5, 2]"
    :camera-options="{ fov: 42, near: 0.1, far: 40 }"
    :clear-color="0x03060d"
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="DOWN ROTATE"
        title="曲线飞行 · 旋转下落"
        note="导弹沿 CatmullRom 曲线俯冲，切线决定朝向，自旋绕飞行轴叠加。"
        :stats="[
          { label: '曲线', value: 'Spline' },
          { label: '模型', value: 'GLB' },
        ]"
      />
    </template>
  </ExampleScene>
</template>

<script setup lang="ts">
import { onUnmounted } from 'vue'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import ExampleScene from '@three-examples/ExampleScene.vue'
import SceneHud from '@three-examples/shared/SceneHud.vue'
import { addDustField, addStudioFloor } from '@three-examples/shared/lab'
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js'

const props = defineProps({
  example: {
    type: Object,
    default: () => ({}),
  },
})

let gui: GUI | null = null

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x03060d)
  scene.fog = new THREE.Fog(0x03060d, 18, 42)
  if (controls) {
    controls.target.set(4, 5, 2)
    controls.enableDamping = true
    controls.update()
  }

  addStudioFloor(scene, { y: -1.2, size: 28, color: 0x07101a, gridColor: 0x173e54 })
  addDustField(scene, { count: 360, radius: 20, color: 0x4f83ff, size: 0.03, opacity: 0.34 })
  scene.add(new THREE.AmbientLight(0x7f9dd8, 0.4))
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.2)
  keyLight.position.set(5, 10, 7)
  scene.add(keyLight)

  const curve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-4, 2, -4),
      new THREE.Vector3(0, 9, 0),
      new THREE.Vector3(5, 5, 2),
      new THREE.Vector3(8, 1.2, -1),
    ],
    false,
    'catmullrom',
    0.42
  )
  const curvePoints = curve.getPoints(160)
  const guide = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(curvePoints),
    new THREE.LineBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.32 })
  )
  scene.add(guide)
  const trail = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 120, 0.045, 8, false),
    new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  )
  scene.add(trail)

  const markings: THREE.Mesh[] = []
  ;[0.35, 0.7, 0.9].forEach((t) => {
    const marker = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.025, 8, 48),
      new THREE.MeshBasicMaterial({
        color: 0xf472b6,
        transparent: true,
        opacity: 0.32,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
    marker.position.copy(curve.getPointAt(t))
    marker.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), curve.getTangentAt(t))
    scene.add(marker)
    markings.push(marker)
  })

  const missile = new THREE.Group()
  scene.add(missile)
  const fallback = new THREE.Mesh(
    new THREE.ConeGeometry(0.22, 1.4, 16),
    new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0x7c2d12, metalness: 0.6, roughness: 0.3 })
  )
  fallback.rotation.x = Math.PI / 2
  missile.add(fallback)
  missile.visible = true

  const loader = new GLTFLoader()
  loader.load(
    (props.example?.globals?.FILE_HOST || '/external-examples/3d-file-server/') + 'models/glb/daodan.glb',
    (gltf) => {
      const model = gltf.scene
      const box = new THREE.Box3().setFromObject(model)
      const size = box.getSize(new THREE.Vector3())
      const scale = 2.4 / Math.max(size.x, size.y, size.z)
      model.scale.setScalar(scale)
      const scaledBox = new THREE.Box3().setFromObject(model)
      model.position.sub(scaledBox.getCenter(new THREE.Vector3()))
      model.traverse((object: any) => {
        if (object.isMesh) {
          object.castShadow = true
          if (object.material) object.material = new THREE.MeshStandardMaterial({ color: 0xdbeafe, metalness: 0.65, roughness: 0.28 })
        }
      })
      missile.clear()
      missile.add(model)
    },
    undefined,
    () => {
      // 模型失败时保留橙色锥体，曲线运动不受影响。
    }
  )

  const params = { speed: 0.06, spin: 0.15, showTrail: true }
  gui = new GUI({ title: '飞行参数' })
  gui.add(params, 'speed', 0.01, 0.2, 0.005).name('沿曲线速度')
  gui.add(params, 'spin', 0, 0.8, 0.01).name('自旋速度')
  gui.add(params, 'showTrail').name('轨迹').onChange((value: boolean) => {
    guide.visible = value
    trail.visible = value
    markings.forEach((marker) => { marker.visible = value })
  })

  let t = 0
  let spinAngle = 0
  const baseDir = new THREE.Vector3(0, 0, 1)
  ctx.addUpdateCallback((delta: number) => {
    t = (t + params.speed * delta * 4) % 1
    spinAngle += params.spin * delta * 2
    missile.position.copy(curve.getPointAt(t))
    const tangent = curve.getTangentAt(t).normalize()
    const look = new THREE.Quaternion().setFromUnitVectors(baseDir, tangent)
    const spin = new THREE.Quaternion().setFromAxisAngle(tangent, spinAngle)
    missile.quaternion.copy(look).premultiply(spin)
    markings.forEach((marker, index) => {
      ;(marker.material as THREE.MeshBasicMaterial).opacity = 0.2 + Math.sin(t * 12 + index) * 0.1
    })
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
