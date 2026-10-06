<!--
  合并示例：Ogl 光照模型（吸收 graphics/lights 4 条课时）
  原条目：ambient-light（环境光）/ directional-light（平行光）/ point-light（点光源）/
          spot-light（聚光灯）
  四条课时同一场景（圆环/球/立方体/圆柱四个 Mesh），仅片元着色器与光照 uniform
  不同。此处四种光照各建一个 Program（顶点着色器取三者的超集），切换条换挂到
  Mesh 上的 program。颜色拾取 GUI 不保留，交互保留 Orbit 轨道控制。
-->
<template>
  <div ref="rootRef" class="merged-root">
    <canvas width="512" height="512"></canvas>
    <div class="mode-bar">
      <button
        v-for="l in LIGHTS"
        :key="l"
        class="mode-pill"
        :class="{ active: l === activeLabel }"
        type="button"
        @click="switchLight(l)"
      >
        {{ l }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { Renderer, Camera, Transform, Program, Sphere, Box, Cylinder, Torus, Mesh, Orbit } from '@webgl-examples/jsm-compat/graphics/common/lib/ogl/index.mjs'

const activeLabel = ref('环境光')
const rootRef = ref<HTMLElement | null>(null)
let meshes: any[] = []
let programs: Record<string, any> = {}
let cleanupFns: Array<() => void> = []

const LIGHTS = ['环境光', '平行光', '点光源', '聚光灯']

// 顶点着色器：平行光的 vDir + 点光/聚光的 vPos 超集
const vertex = /* glsl */ `
  precision highp float;

  attribute vec3 position;
  attribute vec3 normal;
  uniform mat4 modelViewMatrix;
  uniform mat4 projectionMatrix;
  uniform mat4 viewMatrix;
  uniform mat3 normalMatrix;
  uniform vec3 directionalLight;

  varying vec3 vNormal;
  varying vec3 vDir;
  varying vec3 vPos;

  void main() {
    vec4 invDirectional = viewMatrix * vec4(directionalLight, 0.0);
    vDir = -invDirectional.xyz;
    vNormal = normalize(normalMatrix * normal);
    vec4 pos = modelViewMatrix * vec4(position, 1.0);
    vPos = pos.xyz;
    gl_Position = projectionMatrix * pos;
  }
`

const FRAGMENTS: Record<string, string> = {
  环境光: /* glsl */ `
    precision highp float;
    uniform vec3 ambientLight;
    uniform vec3 materialReflection;
    void main() {
      gl_FragColor.rgb = ambientLight * materialReflection;
      gl_FragColor.a = 1.0;
    }
  `,
  平行光: /* glsl */ `
    precision highp float;
    uniform vec3 ambientLight;
    uniform vec3 materialReflection;
    uniform vec3 directionalLightColor;
    varying vec3 vNormal;
    varying vec3 vDir;
    void main() {
      float cos = max(dot(normalize(vDir), vNormal), 0.0);
      vec3 diffuse = cos * directionalLightColor;
      gl_FragColor.rgb = (ambientLight + diffuse) * materialReflection;
      gl_FragColor.a = 1.0;
    }
  `,
  点光源: /* glsl */ `
    precision highp float;
    uniform vec3 ambientLight;
    uniform vec3 materialReflection;
    uniform vec3 pointLightColor;
    uniform vec3 pointLightPosition;
    uniform vec3 pointLightDecayFactor;
    uniform mat4 viewMatrix;
    varying vec3 vNormal;
    varying vec3 vPos;
    void main() {
      vec3 dir = (viewMatrix * vec4(pointLightPosition, 1.0)).xyz - vPos;
      float dis = length(dir);
      float cos = max(dot(normalize(dir), vNormal), 0.0);
      float decay = min(1.0, 1.0 /
        (pointLightDecayFactor.x * pow(dis, 2.0) + pointLightDecayFactor.y * dis + pointLightDecayFactor.z));
      vec3 diffuse = decay * cos * pointLightColor;
      gl_FragColor.rgb = (ambientLight + diffuse) * materialReflection;
      gl_FragColor.a = 1.0;
    }
  `,
  聚光灯: /* glsl */ `
    precision highp float;
    uniform mat4 viewMatrix;
    uniform vec3 ambientLight;
    uniform vec3 materialReflection;
    uniform vec3 spotLightColor;
    uniform vec3 spotLightPosition;
    uniform vec3 spotLightDecayFactor;
    uniform vec3 spotLightDirection;
    uniform float spotLightAngle;
    varying vec3 vNormal;
    varying vec3 vPos;
    void main() {
      vec3 invLight = (viewMatrix * vec4(spotLightPosition, 1.0)).xyz - vPos;
      vec3 invNormal = normalize(invLight);
      float dis = length(invLight);
      vec3 dir = (viewMatrix * vec4(spotLightDirection, 0.0)).xyz;
      float ang = cos(spotLightAngle);
      float r = step(ang, dot(invNormal, normalize(-dir)));
      float cos = max(dot(invNormal, vNormal), 0.0);
      float decay = min(1.0, 1.0 /
        (spotLightDecayFactor.x * pow(dis, 2.0) + spotLightDecayFactor.y * dis + spotLightDecayFactor.z));
      vec3 diffuse = r * decay * cos * spotLightColor;
      gl_FragColor.rgb = (ambientLight + diffuse) * materialReflection;
      gl_FragColor.a = 1.0;
    }
  `,
}

// 各光源 uniform 值照搬原课时
const LIGHT_UNIFORMS: Record<string, Record<string, { value: unknown }>> = {
  环境光: {},
  平行光: {
    directionalLight: { value: [1, 0, 0] },
    directionalLightColor: { value: [1, 1, 1] },
  },
  点光源: {
    pointLightPosition: { value: [3, 3, 0] },
    pointLightColor: { value: [1, 1, 1] },
    pointLightDecayFactor: { value: [0.05, 0, 1] },
  },
  聚光灯: {
    spotLightPosition: { value: [3, 3, 0] },
    spotLightColor: { value: [1, 1, 1] },
    spotLightDecayFactor: { value: [0.05, 0, 1] },
    spotLightDirection: { value: [-1, -1, 0] },
    spotLightAngle: { value: Math.PI / 12 },
  },
}

// 四个 Mesh 的材质色（同原课时：蓝/品红/绿/红）
const MATERIALS = [
  [0, 0, 1],
  [1, 0, 1],
  [0, 0.5, 0],
  [1, 0, 0],
]

onMounted(() => {
  const canvas = rootRef.value!.querySelector('canvas') as HTMLCanvasElement
  const renderer = new Renderer({ canvas, width: 512, height: 512 })
  const gl = renderer.gl
  gl.clearColor(1, 1, 1, 1)

  const camera = new Camera(gl, { fov: 35 })
  camera.position.set(0, 1, 7)
  camera.lookAt([0, 0, 0])
  const scene = new Transform()
  const controls = new Orbit(camera)
  cleanupFns.push(() => controls.remove())

  const ambientLight = { value: [0.5, 0.5, 0.5] }
  programs = {}
  for (const label of LIGHTS) {
    programs[label] = LIGHTS.map((_, i) => {
      const program = new Program(gl, {
        vertex,
        fragment: FRAGMENTS[label],
        uniforms: {
          ambientLight,
          materialReflection: { value: MATERIALS[i] },
          directionalLight: { value: [1, 0, 0] },
          ...LIGHT_UNIFORMS[label],
        },
      })
      return program
    })
  }

  const geometries = [new Torus(gl), new Sphere(gl), new Box(gl), new Cylinder(gl)]
  const positions = [
    [0, 1.3, 0],
    [1.3, 0, 0],
    [0, -1.3, 0],
    [-1.3, 0, 0],
  ]
  meshes = geometries.map((geometry, i) => {
    const mesh = new Mesh(gl, { geometry, program: programs[activeLabel.value][i] })
    mesh.position.set(...positions[i])
    mesh.setParent(scene)
    return mesh
  })

  let rafId = 0
  function update() {
    rafId = requestAnimationFrame(update)
    controls.update()
    renderer.render({ scene, camera })
  }
  update()
  cleanupFns.push(() => {
    cancelAnimationFrame(rafId)
    renderer.gl.getExtension('WEBGL_lose_context')?.loseContext()
  })
})

function switchLight(label: string) {
  if (label === activeLabel.value) return
  activeLabel.value = label
  meshes.forEach((mesh, i) => {
    mesh.program = programs[label][i]
  })
}
</script>

<style scoped>
.merged-root {
  position: relative;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
}

.mode-bar {
  position: absolute;
  top: 12px;
  left: 12px;
  z-index: 10;
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.mode-pill {
  padding: 4px 10px;
  border: 1px solid rgba(0, 0, 0, 0.2);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.9);
  color: #333;
  font-size: 12px;
  cursor: pointer;
}

.mode-pill.active {
  background: #222;
  border-color: transparent;
  color: #fff;
}
</style>
