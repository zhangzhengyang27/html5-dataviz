<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[17, 12, 22]"
    :camera-look-at="[0, 4, 0]"
    :camera-options="{ fov: 42, near: 0.1, far: 90 }"
    :clear-color="0x03060d"
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="CITY LINE"
        title="上海描边 · 建筑线框"
        note="整座上海 FBX 被压暗成深蓝体块，所有建筑轮廓用 EdgesGeometry 提成冷白线；一道扫描光幕沿 Z 轴穿过街区。"
        :stats="[
          { label: '模型', value: 'shanghai.FBX' },
          { label: '描边', value: 'Edges' },
        ]"
      />
    </template>
  </ExampleScene>
</template>

<script setup lang="ts">
import { onUnmounted } from 'vue'
import * as THREE from 'three'
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js'
import ExampleScene from '@three-examples/ExampleScene.vue'
import SceneHud from '@three-examples/shared/SceneHud.vue'
import { addDustField, addStudioFloor } from '@three-examples/shared/lab'
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js'

let gui: GUI | null = null
let cityHolder: THREE.Group | null = null
let scanPlane: THREE.Mesh | null = null

const props = defineProps({
  example: {
    type: Object,
    default: () => ({}),
  },
})

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x03060d)
  scene.fog = new THREE.Fog(0x03060d, 25, 60)
  controls.target.set(0, 4, 0)
  controls.enableDamping = true
  controls.update()

  addStudioFloor(scene, { y: 0, size: 60, color: 0x040a12, gridColor: 0x164e63, gridOpacity: 0.24 })
  addDustField(scene, { count: 520, radius: 30, color: 0x93c5fd, size: 0.034, opacity: 0.24 })

  scene.add(new THREE.AmbientLight(0x26364d, 1.8))
  const key = new THREE.DirectionalLight(0xc7e7ff, 1.8)
  key.position.set(10, 18, 12)
  scene.add(key)

  const cityHolderGroup = new THREE.Group()
  scene.add(cityHolderGroup)
  cityHolder = cityHolderGroup

  const cityMaterial = new THREE.MeshStandardMaterial({
    color: 0x081522,
    metalness: 0.35,
    roughness: 0.58,
    emissive: 0x0b2a3b,
    emissiveIntensity: 0.35,
  })
  const edgeMaterial = new THREE.LineBasicMaterial({
    color: 0xa5f3fc,
    transparent: true,
    opacity: 0.58,
    blending: THREE.AdditiveBlending,
  })

  new FBXLoader().load(
    props.example?.globals?.FILE_HOST + 'models/fbx/shanghai.FBX',
    (model) => {
      const box = new THREE.Box3().setFromObject(model)
      const size = box.getSize(new THREE.Vector3())
      const scale = 24 / Math.max(size.x, size.y, size.z, 0.001)
      model.scale.setScalar(scale)
      model.updateMatrixWorld(true)
      const box2 = new THREE.Box3().setFromObject(model)
      const center = box2.getCenter(new THREE.Vector3())
      model.position.x -= center.x
      model.position.z -= center.z
      model.position.y -= box2.min.y
      model.updateMatrixWorld(true)

      cityHolderGroup.add(model)
      cityHolderGroup.updateMatrixWorld(true)

      const edges: THREE.LineSegments[] = []
      model.traverse((child: any) => {
        if (!child.isMesh) return
        child.material = cityMaterial
        const outline = new THREE.LineSegments(new THREE.EdgesGeometry(child.geometry, 26), edgeMaterial)
        outline.applyMatrix4(child.matrixWorld)
        cityHolderGroup.add(outline)
        edges.push(outline)
      })
      // 保留线框引用，滑杆可统一控制显示。
      cityHolderGroup.userData.edges = edges
    },
    undefined,
    () => console.warn('[cityLine] 上海模型加载失败')
  )

  const scanMaterial = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(0x22d3ee) } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        float core = smoothstep(0.5, 0.0, abs(vUv.x - 0.5));
        float vertical = smoothstep(0.0, 0.2, vUv.y) * (1.0 - smoothstep(0.72, 1.0, vUv.y));
        float noise = 0.5 + 0.5 * sin(vUv.y * 28.0 + uTime * 8.0);
        gl_FragColor = vec4(uColor, core * vertical * (0.15 + noise * 0.12));
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  })
  scanPlane = new THREE.Mesh(new THREE.PlaneGeometry(22, 5.2), scanMaterial)
  scanPlane.position.y = 2.6
  scene.add(scanPlane)

  const params = { spin: 0.06, scan: 0.6, edges: true, beam: true }
  gui = new GUI({ title: '上海描边' })
  gui.add(params, 'spin', 0, 0.4, 0.01).name('城市旋转')
  gui.add(params, 'scan', 0, 2, 0.01).name('扫描速度')
  gui.add(params, 'edges').name('轮廓线').onChange((value: boolean) => {
    const edges = cityHolderGroup.userData.edges as THREE.LineSegments[] | undefined
    edges?.forEach((edge) => (edge.visible = value))
  })
  gui.add(params, 'beam').name('扫描光幕').onChange((value: boolean) => {
    if (scanPlane) scanPlane.visible = value
  })

  let time = 0
  ctx.addUpdateCallback((delta: number) => {
    time += delta
    if (scanPlane) {
      const progress = (time * params.scan * 0.25) % 2
      scanPlane.position.z = -16 + progress * 32
      ;(scanPlane.material as THREE.ShaderMaterial).uniforms.uTime.value = time
      scanPlane.visible = params.beam
    }
    if (params.spin) cityHolderGroup.rotation.y += delta * params.spin
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
  cityHolder = null
  scanPlane = null
})
</script>