<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 7, 14]"
    :camera-look-at="[0, 1.2, 0]"
    :camera-options="{ fov: 42, near: 0.1, far: 60 }"
    :clear-color="0x03060d"
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="PLANE SCAN"
        title="平面扫描 · 雷达环"
        note="雷达环从中心向外扩散，扫过全息地台上的几何体；网格和扫描环都由片元着色器绘制。"
        :stats="[
          { label: '扫描环', value: 2 },
          { label: '几何体', value: 6 },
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

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x03060d)
  scene.fog = new THREE.Fog(0x03060d, 18, 42)
  if (controls) {
    controls.target.set(0, 1.2, 0)
    controls.enableDamping = true
    controls.update()
  }

  addStudioFloor(scene, { y: -0.06, size: 36, color: 0x05101a, gridColor: 0x153b4a })
  addDustField(scene, { count: 280, radius: 20, color: 0x67e8f9, size: 0.03, opacity: 0.3 })

  const stageMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uWidth: { value: 0.035 },
      uGrid: { value: 28 },
      uColor: { value: new THREE.Color(0x22d3ee) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uWidth;
      uniform float uGrid;
      uniform vec3 uColor;
      varying vec2 vUv;
      void main() {
        vec2 centered = vUv - 0.5;
        vec2 coord = vUv * uGrid;
        vec2 grid = abs(fract(coord - 0.5) - 0.5) / fwidth(coord);
        float line = 1.0 - min(min(grid.x, grid.y), 1.0);
        float radius = length(centered) * 2.0;
        float scan = fract(uTime * 0.28);
        float ring = smoothstep(uWidth, 0.0, abs(radius - scan));
        float inner = smoothstep(uWidth * 0.5, 0.0, abs(radius - fract(uTime * 0.28 + 0.4)));
        float angle = atan(centered.y, centered.x);
        float sweep = smoothstep(0.12, 0.0, abs(mod(angle - uTime * 1.8, 6.28318) - 3.14159));
        float fade = smoothstep(1.0, 0.7, radius);
        vec3 color = uColor * (0.3 + ring * 1.8 + sweep * 0.7);
        gl_FragColor = vec4(color, (line * 0.32 + ring + inner * 0.35 + sweep * 0.35) * fade);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })

  const stage = new THREE.Mesh(new THREE.PlaneGeometry(18, 18), stageMaterial)
  stage.rotation.x = -Math.PI / 2
  stage.position.y = 0.01
  scene.add(stage)

  const centerPillar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 7, 8),
    new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false })
  )
  centerPillar.position.y = 3.5
  scene.add(centerPillar)

  const centerLight = new THREE.PointLight(0x22d3ee, 8, 12, 2)
  centerLight.position.set(0, 2.2, 0)
  scene.add(centerLight)

  const objectGroup = new THREE.Group()
  scene.add(objectGroup)

  const coreMaterial = new THREE.MeshStandardMaterial({
    color: 0x0d3b4f,
    metalness: 0.45,
    roughness: 0.25,
    emissive: 0x0e7490,
    emissiveIntensity: 0.9,
    wireframe: false,
  })
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.3, 1), coreMaterial)
  core.position.y = 1.8
  objectGroup.add(core)

  const coreWire = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1.32, 1),
    new THREE.MeshBasicMaterial({ color: 0x67e8f9, wireframe: true, transparent: true, opacity: 0.28, depthWrite: false })
  )
  coreWire.position.copy(core.position)
  objectGroup.add(coreWire)

  const towerMaterials = [0x22d3ee, 0xa78bfa, 0xf472b6]
  for (let i = 0; i < 5; i++) {
    const angle = (i / 5) * Math.PI * 2 + 0.4
    const radius = 4.3
    const height = 1.2 + (i % 3) * 0.7
    const tower = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, height, 0.55),
      new THREE.MeshStandardMaterial({
        color: 0x14232d,
        metalness: 0.4,
        roughness: 0.35,
        emissive: towerMaterials[i % towerMaterials.length],
        emissiveIntensity: 0.35,
      })
    )
    tower.position.set(Math.cos(angle) * radius, height / 2 + 0.1, Math.sin(angle) * radius)
    tower.castShadow = true
    objectGroup.add(tower)

    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 12, 8),
      new THREE.MeshBasicMaterial({ color: towerMaterials[i % towerMaterials.length] })
    )
    cap.position.set(tower.position.x, height + 0.16, tower.position.z)
    objectGroup.add(cap)
  }

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(6.2, 0.045, 6, 160),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false })
  )
  ring.rotation.x = Math.PI / 2
  ring.position.y = 0.08
  scene.add(ring)

  const params = { speed: 1, scanWidth: 0.035, showObjects: true, spin: 0.18 }
  gui = new GUI({ title: '平面扫描' })
  gui.add(params, 'speed', 0.1, 2.5, 0.05).name('扫描速度')
  gui.add(params, 'scanWidth', 0.01, 0.12, 0.005).name('扫描环宽度').onChange((value: number) => {
    stageMaterial.uniforms.uWidth.value = value
  })
  gui.add(params, 'showObjects').name('全息物体').onChange((value: boolean) => {
    objectGroup.visible = value
  })
  gui.add(params, 'spin', 0, 0.6, 0.01).name('整体旋转')

  let time = 0
  ctx.addUpdateCallback((delta: number) => {
    time += delta
    stageMaterial.uniforms.uTime.value = time * params.speed
    objectGroup.rotation.y += delta * params.spin
    ring.rotation.z += delta * params.spin * 1.6
    coreWire.rotation.y += delta * 0.5
    core.rotation.y += delta * 0.2
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
