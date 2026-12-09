<template>
  <ExampleScene
    camera="perspective"
    :camera-position="[0, 9.5, 18]"
    :camera-look-at="[0, 6.5, 0]"
    :camera-options="{ fov: 45, near: 0.1, far: 60 }"
    :clear-color="0x04030a"
    shadow-map
    antialias
    @ready="onReady"
  >
    <template #default>
      <SceneHud
        kicker="AMMO PHYSICS"
        title="Ammo 物理 · 钉子板"
        note="Ammo.js 驱动 28 个小球穿过钉子阵；每一次落点由碰撞决定，钉子与挡板都是静态刚体。"
        :stats="[
          { label: '小球', value: 28 },
          { label: '钉子', value: 15 },
        ]"
      />
    </template>
  </ExampleScene>
</template>

<script setup lang="ts">
import { onUnmounted } from 'vue'
import * as THREE from 'three'
import { AmmoPhysics } from 'three/examples/jsm/physics/AmmoPhysics.js'
import ExampleScene from '@three-examples/ExampleScene.vue'
import SceneHud from '@three-examples/shared/SceneHud.vue'
import { addDustField } from '@three-examples/shared/lab'
import { GUI } from 'three/examples/jsm/libs/lil-gui.module.min.js'

let gui: GUI | null = null
let physics: any = null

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

  scene.background = new THREE.Color(0x04030a)
  scene.fog = new THREE.Fog(0x04030a, 22, 48)
  if (controls) {
    controls.target.set(0, 6.5, 0)
    controls.enableDamping = true
    controls.update()
  }

  scene.add(new THREE.AmbientLight(0x7c8db5, 0.6))
  const keyLight = new THREE.DirectionalLight(0xfff1dc, 3.2)
  keyLight.position.set(6, 16, 10)
  keyLight.castShadow = true
  keyLight.shadow.mapSize.set(1024, 1024)
  scene.add(keyLight)
  const rimLight = new THREE.DirectionalLight(0x38bdf8, 2.2)
  rimLight.position.set(-8, 8, -10)
  scene.add(rimLight)
  const magentaLight = new THREE.PointLight(0xf472b6, 8, 24, 2)
  magentaLight.position.set(4, 4, 4)
  scene.add(magentaLight)

  addDustField(scene, { count: 260, radius: 24, color: 0x67e8f9, size: 0.03, opacity: 0.25 })

  const board = new THREE.Group()
  scene.add(board)

  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(14, 0.8, 4),
    new THREE.MeshStandardMaterial({ color: 0x0b111a, metalness: 0.5, roughness: 0.4 })
  )
  floor.position.y = -0.1
  floor.receiveShadow = true
  floor.userData.physics = { mass: 0 }
  board.add(floor)

  const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(14, 17, 0.4),
    new THREE.MeshStandardMaterial({ color: 0x07101a, metalness: 0.2, roughness: 0.7 })
  )
  backWall.position.set(0, 7.5, -1.6)
  backWall.receiveShadow = true
  backWall.userData.physics = { mass: 0 }
  board.add(backWall)

  const panel = new THREE.Mesh(
    new THREE.PlaneGeometry(13.8, 16.8),
    new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: `
        varying vec2 vUv;
        uniform float uTime;
        void main() {
          vec2 coord = vUv * vec2(28.0, 24.0);
          vec2 grid = abs(fract(coord - 0.5) - 0.5) / fwidth(coord);
          float line = 1.0 - min(min(grid.x, grid.y), 1.0);
          float scan = smoothstep(0.04, 0.0, abs(vUv.y - fract(uTime * 0.12)));
          gl_FragColor = vec4(0.08, 0.42, 0.55, line * 0.16 + scan * 0.22);
        }
      `,
      transparent: true,
      depthWrite: false,
    })
  )
  panel.position.set(0, 7.5, -1.38)
  board.add(panel)

  for (const side of [-1, 1]) {
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 17, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x0d1722, metalness: 0.6, roughness: 0.3 })
    )
    wall.position.set(side * 7.15, 7.5, -0.4)
    wall.userData.physics = { mass: 0 }
    board.add(wall)

    const rail = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 17, 0.06),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false })
    )
    rail.position.set(side * 6.98, 7.5, 0.7)
    board.add(rail)
  }

  const pegMaterial = new THREE.MeshStandardMaterial({
    color: 0x123142,
    metalness: 0.5,
    roughness: 0.25,
    emissive: 0x0e7490,
    emissiveIntensity: 0.8,
  })

  const random = seededRandom(77)
  for (let row = 0; row < 5; row++) {
    const y = 11.2 - row * 2
    const count = row + 2
    for (let i = 0; i < count; i++) {
      const x = (i - (count - 1) / 2) * 1.9
      const peg = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), pegMaterial)
      peg.position.set(x, y, 0.2)
      peg.userData.physics = { mass: 0 }
      board.add(peg)

      const glow = new THREE.Mesh(
        new THREE.SphereGeometry(0.34, 16, 12),
        new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false })
      )
      glow.position.set(x, y, 0.2)
      board.add(glow)
    }
  }

  for (let i = 0; i < 5; i++) {
    const divider = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 1.15, 2.4),
      new THREE.MeshStandardMaterial({ color: 0x1a2936, metalness: 0.6, roughness: 0.35 })
    )
    divider.position.set((i - 2) * 2.45, 0.72, 0.3)
    divider.userData.physics = { mass: 0 }
    board.add(divider)
  }

  const ballGroup = new THREE.Group()
  scene.add(ballGroup)
  const palette = [0x67e8f9, 0xa78bfa, 0xf472b6, 0xfacc15, 0x34d399]
  const ballGeometry = new THREE.SphereGeometry(0.3, 20, 14)

  const addBall = (x: number, y: number, z: number, index: number) => {
    const ball = new THREE.Mesh(
      ballGeometry,
      new THREE.MeshStandardMaterial({
        color: palette[index % palette.length],
        metalness: 0.35,
        roughness: 0.28,
      })
    )
    ball.position.set(x, y, z)
    ball.castShadow = true
    ball.userData.physics = { mass: 0.6, restitution: 0.42 }
    ballGroup.add(ball)
    if (physics) physics.addMesh(ball, 0.6, 0.42)
    return ball
  }

  for (let i = 0; i < 28; i++) {
    addBall((random() - 0.5) * 9, 14 + random() * 2.2, 0, i)
  }

  const params = { drop: () => {
    for (let i = 0; i < 12; i++) {
      addBall((random() - 0.5) * 9, 14 + random() * 2.2, 0, 100 + i)
    }
  } }
  gui = new GUI({ title: 'Ammo 钉子板' })
  gui.add(params, 'drop').name('再来一波')

  ctx.addUpdateCallback((delta: number) => {
    ;(panel.material as THREE.ShaderMaterial).uniforms.uTime.value += delta
  })

  AmmoPhysics().then((loaded: any) => {
    physics = loaded
    loaded.addScene(scene)
  })
}

onUnmounted(() => {
  gui?.destroy()
  gui = null
})
</script>
