<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 9, 34]"
    :camera-look-at="[0, 0, 0]"
    :camera-options="{ fov: 42, near: 0.1, far: 80 }"
    :clear-color="0x04070e"
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="GRID MATERIAL"
        title="网格材质 · 参数化表面"
        note="同一个 ShaderMaterial 可以套在不同几何体上；横纵网格密度和线宽实时可调。"
        :stats="[
          { label: '几何', value: 7 },
          { label: '材质', value: 'GLSL' },
        ]"
      />
    </template>
  </ExampleScene>
</template>

<script setup lang="ts">
import { onUnmounted } from 'vue'
import * as THREE from 'three'
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js'
import ExampleScene from '@three-examples/ExampleScene.vue'
import SceneHud from '@three-examples/shared/SceneHud.vue'
import { addDustField, addStudioFloor } from '@three-examples/shared/lab'

let gui: GUI | null = null

function onReady(ctx: any) {
  const scene = ctx.scene as THREE.Scene
  const controls = ctx.controls

  scene.background = new THREE.Color(0x04070e)
  scene.fog = new THREE.Fog(0x04070e, 36, 70)
  if (controls) {
    controls.target.set(0, 0, 0)
    controls.enableDamping = true
    controls.update()
  }

  addStudioFloor(scene, { y: -17, size: 56, color: 0x06101a, gridColor: 0x173e54 })
  addDustField(scene, { count: 300, radius: 28, color: 0x4f83ff, size: 0.055, opacity: 0.32 })

  const gridMaterial = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.FrontSide,
    depthWrite: true,
    uniforms: {
      color: { value: new THREE.Color(0x00e5ff) },
      gridX: { value: 24 },
      gridY: { value: 12 },
      lineWidth: { value: 0.9 },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 color;
      uniform float gridX;
      uniform float gridY;
      uniform float lineWidth;
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        vec2 scaled = vUv * vec2(gridX, gridY);
        vec2 f = abs(fract(scaled - 0.5) - 0.5);
        vec2 df = fwidth(scaled);
        vec2 line = smoothstep(df * lineWidth, df * lineWidth * 1.8, f);
        float alpha = 1.0 - min(line.x, line.y);
        float pulse = 0.62 + 0.38 * sin(uTime * 1.8 + vUv.y * 7.0);
        vec3 mixed = color * (0.55 + alpha * 1.3) * pulse;
        if (alpha < 0.06) discard;
        gl_FragColor = vec4(mixed, alpha * 0.9);
      }
    `,
  })

  const geometries = {
    TorusKnot: new THREE.TorusKnotGeometry(13, 3.8, 160, 20),
    Cylinder: new THREE.CylinderGeometry(13, 13, 34, 64),
    Sphere: new THREE.SphereGeometry(17, 64, 40),
    Torus: new THREE.TorusGeometry(14, 4.5, 32, 64),
    Box: new THREE.BoxGeometry(26, 26, 26),
    Cone: new THREE.ConeGeometry(14, 34, 64),
    Capsule: new THREE.CapsuleGeometry(9, 18, 16, 32),
  }

  const object = new THREE.Mesh(geometries.TorusKnot, gridMaterial)
  scene.add(object)

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(20, 0.05, 6, 140),
    new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  )
  halo.rotation.x = Math.PI / 2
  halo.position.y = -0.2
  scene.add(halo)

  const params = {
    geometry: 'TorusKnot',
    color: '#00e5ff',
    gridX: 24,
    gridY: 12,
    lineWidth: 0.9,
  }
  gui = new GUI({ title: '网格材质' })
  gui.add(params, 'geometry', Object.keys(geometries)).name('几何体').onChange((value: string) => {
    object.geometry = (geometries as any)[value]
  })
  gui.add(params, 'gridX', 1, 100, 1).name('横向网格').onChange((value: number) => {
    gridMaterial.uniforms.gridX.value = value
  })
  gui.add(params, 'gridY', 1, 100, 1).name('纵向网格').onChange((value: number) => {
    gridMaterial.uniforms.gridY.value = value
  })
  gui.add(params, 'lineWidth', 0.2, 5, 0.1).name('线条粗细').onChange((value: number) => {
    gridMaterial.uniforms.lineWidth.value = value
  })
  gui.addColor(params, 'color').name('网格颜色').onChange((value: string) => {
    gridMaterial.uniforms.color.value.set(value)
  })

  let time = 0
  ctx.addUpdateCallback((delta: number) => {
    time += delta
    object.rotation.y += delta * 0.16
    object.rotation.x = Math.sin(time * 0.4) * 0.16
    gridMaterial.uniforms.uTime.value = time
    halo.rotation.z += delta * 0.04
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
