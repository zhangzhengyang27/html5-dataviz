<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 6.5, 14]"
    :camera-look-at="[0, 5.6, -2]"
    :camera-options="{ fov: 40, near: 0.1, far: 50 }"
    :clear-color="0x04030a"
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="RASTER GRID"
        title="光栅网格 · 扫描墙"
        note="网格墙在片元着色器里生成行扫描线，前方像素柱的高度各不相同，扫描线横向掠过。"
        :stats="[
          { label: '网格', value: '42 × 24' },
          { label: '像素柱', value: 13 },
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

  scene.background = new THREE.Color(0x04030a)
  scene.fog = new THREE.Fog(0x04030a, 14, 38)
  if (controls) {
    controls.target.set(0, 5.6, -2)
    controls.enableDamping = true
    controls.update()
  }

  addStudioFloor(scene, { y: 0, size: 38, color: 0x06050d, gridColor: 0x2a1a42 })
  addDustField(scene, { count: 280, radius: 18, color: 0x67e8f9, size: 0.03, opacity: 0.28 })

  const wallMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uGridX: { value: 42 },
      uGridY: { value: 24 },
      uColorA: { value: new THREE.Color(0x22d3ee) },
      uColorB: { value: new THREE.Color(0xa855f7) },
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
      uniform float uGridX;
      uniform float uGridY;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;
      void main() {
        vec2 coord = vUv * vec2(uGridX, uGridY);
        vec2 grid = abs(fract(coord - 0.5) - 0.5) / fwidth(coord);
        float line = 1.0 - min(min(grid.x, grid.y), 1.0);
        float scan = smoothstep(0.06, 0.0, abs(vUv.y - fract(uTime * 0.22)));
        float glow = smoothstep(0.65, 0.0, abs(length(vUv - 0.5) - 0.28));
        vec3 color = mix(uColorB, uColorA, vUv.x + sin(vUv.y * 6.0) * 0.15);
        float alpha = line * 0.55 + scan * 0.7 + glow * 0.12;
        gl_FragColor = vec4(color, alpha);
      }
    `,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  })

  const wall = new THREE.Mesh(new THREE.PlaneGeometry(18, 10), wallMaterial)
  wall.position.set(0, 6, -2.4)
  scene.add(wall)

  const frame = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(18, 10, 0.3)),
    new THREE.LineBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.35 })
  )
  frame.position.copy(wall.position)
  scene.add(frame)

  const bars: THREE.Group[] = []
  const caps: THREE.Mesh[] = []
  const barColors = [0x22d3ee, 0xa855f7, 0xf472b6, 0x67e8f9]
  for (let i = 0; i < 13; i++) {
    const x = (i - 6) * 1.32
    const height = 1.2 + (i % 5) * 0.9
    const group = new THREE.Group()
    group.position.set(x, 0.1, -1.2)
    scene.add(group)
    bars.push(group)

    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(0.26, 1, 0.26),
      new THREE.MeshBasicMaterial({
        color: barColors[i % barColors.length],
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    )
    bar.position.y = 0.5
    group.add(bar)
    group.scale.y = height

    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 12, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 })
    )
    cap.position.set(x, height + 0.12, -1.2)
    scene.add(cap)
    caps.push(cap)
  }

  const scanBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 10.2, 0.06),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  )
  scanBar.position.set(0, 6, -1.55)
  scene.add(scanBar)

  const params = { speed: 1, gridX: 42, gridY: 24, autoRotate: false }
  gui = new GUI({ title: '光栅墙' })
  gui.add(params, 'speed', 0.1, 2.5, 0.05).name('扫描速度')
  gui.add(params, 'gridX', 8, 80, 1).name('横向网格').onChange((value: number) => {
    wallMaterial.uniforms.uGridX.value = value
  })
  gui.add(params, 'gridY', 8, 60, 1).name('纵向网格').onChange((value: number) => {
    wallMaterial.uniforms.uGridY.value = value
  })
  gui.add(params, 'autoRotate').name('轻微摆动').onChange((value: boolean) => {
    controls.autoRotate = value
    controls.autoRotateSpeed = 0.25
  })

  let time = 0
  ctx.addUpdateCallback((delta: number) => {
    time += delta * params.speed
    wallMaterial.uniforms.uTime.value = time
    scanBar.position.x = Math.sin(time * 0.8) * 8.4
    scanBar.position.y = 6 + Math.sin(time * 1.3) * 4.4
    bars.forEach((group, index) => {
      const height = 0.7 + Math.abs(Math.sin(time * 0.9 + index * 0.42)) * 4.2
      group.scale.y = height
      caps[index].position.y = height + 0.16
    })
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
