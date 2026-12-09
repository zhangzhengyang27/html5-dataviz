<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[11, 8, 15]"
    :camera-look-at="[0, 2.4, 0]"
    :camera-options="{ fov: 44, near: 0.1, far: 90 }"
    :clear-color="0x03060d"
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="CITY SCAN"
        title="城市扫描 · 环形光带"
        note="整座 FBX 城市替换为深色扫描材质，一圈青色光带从中心向外扩散，掠过楼体时被切出断面。"
        :stats="[
          { label: '模型', value: 'city.FBX' },
          { label: '扫描', value: 'Radial' },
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
  scene.fog = new THREE.Fog(0x03060d, 20, 55)
  controls.target.set(0, 2.4, 0)
  controls.enableDamping = true
  controls.update()

  addStudioFloor(scene, { y: 0, size: 48, color: 0x040a12, gridColor: 0x155e75, gridOpacity: 0.26 })
  addDustField(scene, { count: 550, radius: 24, color: 0x38bdf8, size: 0.03, opacity: 0.24 })

  const uniforms = {
    uTime: { value: 0 },
    uRadius: { value: 0 },
    uColor: { value: new THREE.Color(0x22d3ee) },
    uGlow: { value: 1 },
  }
  const cityMaterial = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec3 vWorld;
      varying vec3 vNormal;
      void main() {
        vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uRadius;
      uniform vec3 uColor;
      uniform float uGlow;
      varying vec3 vWorld;
      varying vec3 vNormal;
      void main() {
        float d = length(vWorld.xz);
        float band = smoothstep(0.68, 0.0, abs(d - uRadius));
        float trail = smoothstep(4.2, 0.0, abs(d - uRadius)) * 0.3;
        float vertical = smoothstep(0.0, 1.0, vWorld.y / 5.0);
        vec3 base = mix(vec3(0.025, 0.05, 0.082), vec3(0.055, 0.14, 0.2), vertical);
        float face = 0.35 + 0.65 * abs(vNormal.y);
        vec3 color = base + uColor * (band * 2.4 + trail) * uGlow * face;
        color += uColor * 0.08 * vertical;
        color += uColor * 0.04 * smoothstep(6.0, 0.0, d);
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  })

  const holder = new THREE.Group()
  scene.add(holder)

  new FBXLoader().load(
    props.example?.globals?.HOST + '/files/model/city.FBX',
    (model) => {
      const box = new THREE.Box3().setFromObject(model)
      const size = box.getSize(new THREE.Vector3())
      const scale = 18 / Math.max(size.x, size.y, size.z, 0.001)
      model.scale.setScalar(scale)
      model.updateMatrixWorld(true)
      const box2 = new THREE.Box3().setFromObject(model)
      const center = box2.getCenter(new THREE.Vector3())
      model.position.x -= center.x
      model.position.z -= center.z
      model.position.y -= box2.min.y
      model.updateMatrixWorld(true)
      model.traverse((child: any) => {
        if (child.isMesh) {
          child.material = cityMaterial
          child.castShadow = false
          child.receiveShadow = false
        }
      })
      holder.add(model)
    },
    undefined,
    () => console.warn('[cityMoveLight] FBX 加载失败')
  )

  const scanRing = new THREE.Mesh(
    new THREE.RingGeometry(0.92, 1, 160),
    new THREE.MeshBasicMaterial({
      color: 0x67e8f9,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  )
  scanRing.rotation.x = -Math.PI / 2
  scanRing.position.y = 0.04
  scene.add(scanRing)

  const params = { speed: 0.35, glow: 1, spin: 0.05, showRing: true }
  gui = new GUI({ title: '城市扫描' })
  gui.add(params, 'speed', 0, 1.2, 0.01).name('扫描速度')
  gui.add(params, 'glow', 0, 2.4, 0.01).name('光带强度').onChange((value: number) => {
    uniforms.uGlow.value = value
  })
  gui.add(params, 'spin', 0, 0.4, 0.01).name('城市自转')
  gui.add(params, 'showRing').name('地面光环').onChange((value: boolean) => {
    scanRing.visible = value
  })

  let time = 0
  ctx.addUpdateCallback((delta: number) => {
    time += delta * params.speed
    const radius = (time * 9) % 14
    uniforms.uTime.value = time
    uniforms.uRadius.value = radius
    scanRing.scale.setScalar(Math.max(0.1, radius))
    scanRing.material.opacity = 0.5 * (1 - radius / 14)
    holder.rotation.y += delta * params.spin
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
