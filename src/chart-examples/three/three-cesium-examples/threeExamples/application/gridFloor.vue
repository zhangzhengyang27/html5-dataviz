<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 4.5, 12]"
    :camera-look-at="[0, 0.4, -7]"
    :camera-options="{ fov: 48, near: 0.1, far: 40 }"
    :clear-color="0x03060d"
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="GRID FLOOR"
        title="网格地面 · 光栅地板"
        note="地面网格由片元着色器实时绘制，光带沿纵深方向推进，远处被雾气吞没。"
        :stats="[
          { label: '网格', value: 'Shader' },
          { label: '光柱', value: 8 },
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
import { addDustField } from '@three-examples/shared/lab'
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js'

let gui: GUI | null = null

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x03060d)
  scene.fog = new THREE.Fog(0x03060d, 10, 32)
  if (controls) {
    controls.target.set(0, 0.4, -7)
    controls.enableDamping = true
    controls.update()
  }

  addDustField(scene, { count: 360, radius: 24, color: 0x4f83ff, size: 0.03, opacity: 0.32 })

  const floorMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uGrid: { value: 54 },
      uGlow: { value: 1 },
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
      uniform float uGrid;
      uniform float uGlow;
      varying vec2 vUv;
      void main() {
        vec2 coord = vUv * uGrid;
        vec2 grid = abs(fract(coord - 0.5) - 0.5) / fwidth(coord);
        float line = 1.0 - min(min(grid.x, grid.y), 1.0);
        float wave = 0.5 + 0.5 * sin(vUv.y * 28.0 - uTime * 2.0);
        float radial = smoothstep(1.0, 0.25, length(vUv - vec2(0.5, 0.45)));
        float edgeFade = smoothstep(0.5, 0.34, length(vUv - 0.5));
        vec3 cyan = vec3(0.05, 0.7, 0.95);
        vec3 violet = vec3(0.45, 0.16, 0.95);
        vec3 color = mix(violet, cyan, wave) * (0.35 + line * 1.35);
        float alpha = line * (0.25 + radial * 0.75) * uGlow * edgeFade;
        gl_FragColor = vec4(color, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
  })

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), floorMaterial)
  floor.rotation.x = -Math.PI / 2
  floor.position.y = 0
  scene.add(floor)

  const horizon = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 16),
    new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `
        varying vec2 vUv;
        uniform float uTime;
        void main() {
          float glow = smoothstep(0.5, 0.0, abs(vUv.y - 0.18));
          float pulse = 0.65 + 0.35 * sin(uTime * 1.4);
          gl_FragColor = vec4(mix(vec3(0.06,0.2,0.45), vec3(0.05,0.8,1.0), glow), glow * pulse * 0.35);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  )
  horizon.position.set(0, 2.4, -30)
  scene.add(horizon)

  const pillars: THREE.Mesh[] = []
  const pillarMaterials: THREE.MeshBasicMaterial[] = []
  for (let i = 0; i < 8; i++) {
    const material = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? 0x22d3ee : 0xa855f7,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    pillarMaterials.push(material)
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 6 + (i % 3) * 2, 8), material)
    pillar.position.set(-14 + i * 4, 2.4, -9 - (i % 4) * 2.5)
    scene.add(pillar)
    pillars.push(pillar)
  }

  const params = { speed: 0.8, glow: 1, showPillars: true }
  gui = new GUI({ title: '光栅地板' })
  gui.add(params, 'speed', 0, 2.5, 0.05).name('光带速度')
  gui.add(params, 'glow', 0, 1.8, 0.01).name('地面亮度').onChange((value: number) => {
    floorMaterial.uniforms.uGlow.value = value
  })
  gui.add(params, 'showPillars').name('远景光柱').onChange((value: boolean) => {
    pillars.forEach((pillar) => { pillar.visible = value })
  })

  let time = 0
  ctx.addUpdateCallback((delta: number) => {
    time += delta
    floorMaterial.uniforms.uTime.value = time * params.speed
    ;(horizon.material as THREE.ShaderMaterial).uniforms.uTime.value = time
    pillars.forEach((pillar, index) => {
      pillar.position.y = 2.4 + Math.sin(time * 0.8 + index) * 0.5
      pillarMaterials[index].opacity = 0.32 + Math.sin(time * 1.5 + index) * 0.16
    })
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
