// @ts-nocheck
import { ref, shallowRef, onMounted, onUnmounted, watch, type Ref } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { CSS2DRenderer, CSS2DObject } from 'three/examples/jsm/renderers/CSS2DRenderer.js'
import { geoMercator } from 'd3-geo'
import { gsap } from 'gsap'
import heatmapJs from 'keli-heatmap.js'
import { useDemo1Store } from '../stores/demo1Store'
import cityData from '../data/cityData'
import loadTexture from '../helpers/loadTexture'

interface CityGeoJSON {
  type: 'FeatureCollection'
  features: Array<{
    type: 'Feature'
    properties: {
      name: string
      center: [number, number]
      centroid: [number, number]
    }
    geometry: {
      type: 'MultiPolygon'
      coordinates: number[][][][]
    }
  }>
}

interface HeatmapGeoJSON {
  type: 'FeatureCollection'
  features: Array<{
    geometry: { coordinates: [number, number] }
    properties: { value: number }
  }>
}

interface CityGroupInfo {
  group: THREE.Group
  tooltip: CSS2DObject
  targetScaleZ: number
  targetZ: number
}

export function useMap(containerRef: Ref<HTMLElement | null>) {
  const store = useDemo1Store()

  const loaded = ref(false)
  const mapPlayComplete = ref(false)

  let scene: THREE.Scene | null = null
  let camera: THREE.PerspectiveCamera | null = null
  let renderer: THREE.WebGLRenderer | null = null
  let labelRenderer: CSS2DRenderer | null = null
  let controls: OrbitControls | null = null
  let animationId = 0
  let resizeHandler: (() => void) | null = null
  let pointerMoveHandler: ((event: PointerEvent) => void) | null = null

  const mapGroup = shallowRef<THREE.Group | null>(null)
  const heatGroup = shallowRef<THREE.Group | null>(null)
  const cloudGroup = shallowRef<THREE.Group | null>(null)
  const bottomGroup = shallowRef<THREE.Group | null>(null)

  const raycaster = new THREE.Raycaster()
  const pointer = new THREE.Vector2()
  const cityGroups: Record<string, CityGroupInfo> = {}
  const cityBars: Record<string, THREE.Group> = {}
  const cityMeshes: THREE.Mesh[] = []
  let hoveredCity: string | null = null

  const initRenderer = () => {
    const container = containerRef.value
    if (!container) return

    const width = container.clientWidth
    const height = container.clientHeight

    scene = new THREE.Scene()
    scene.background = new THREE.Color('#fff5e8')

    camera = new THREE.PerspectiveCamera(50, width / height, 1, 2000)
    camera.position.set(-50, 125, 250)
    camera.lookAt(0, 0, 0)

    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false })
    renderer.setSize(width, height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.toneMapping = THREE.NoToneMapping
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace
    container.appendChild(renderer.domElement)

    labelRenderer = new CSS2DRenderer()
    labelRenderer.setSize(width, height)
    labelRenderer.domElement.style.position = 'absolute'
    labelRenderer.domElement.style.top = '0'
    labelRenderer.domElement.style.left = '0'
    labelRenderer.domElement.style.pointerEvents = 'none'
    container.appendChild(labelRenderer.domElement)

    controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = 0.05
    controls.minDistance = 100
    controls.maxDistance = 300
    controls.enablePan = true
    controls.enableZoom = true
    controls.enableRotate = true
    controls.maxPolarAngle = 1.5

    scene.add(new THREE.AmbientLight(0xffffff, 2))
    const dirLight = new THREE.DirectionalLight('#fff5e8', 12)
    dirLight.position.set(0, 200, 20)
    scene.add(dirLight)
  }

  const loadData = async () => {
    const [mapRes, heatRes] = await Promise.all([
      fetch('/sc-datav/assets/sc.json'),
      fetch('/sc-datav/assets/heatmapData.json'),
    ])
    const mapData = (await mapRes.json()) as CityGeoJSON
    const heatmapData = (await heatRes.json()) as HeatmapGeoJSON
    return { mapData, heatmapData }
  }

  const buildBase = async (data: CityGeoJSON) => {
    const projection = geoMercator()
      .center(data.features[0].properties.centroid)
      .scale(1000)
      .translate([0, 0])

    const depth = 6
    const bbox = new THREE.Box2()
    const regions: Array<{
      city: string
      cityId: [number, number, number]
      shapes: THREE.Shape[]
      shapeGeometries: THREE.ShapeGeometry[]
    }> = []

    const toV2 = (coord: number[]) => {
      const projected = projection(coord as [number, number])
      const v = new THREE.Vector2(projected?.[0] ?? 0, -(projected?.[1] ?? 0))
      bbox.expandByPoint(v)
      return v
    }

    data.features.forEach((feature) => {
      const shapes: THREE.Shape[] = []
      const shapeGeometries: THREE.ShapeGeometry[] = []

      feature.geometry.coordinates.forEach((polygon) => {
        polygon.forEach((ring) => {
          const points = ring.map(toV2)
          const shape = new THREE.Shape(points)
          shapes.push(shape)
          shapeGeometries.push(new THREE.ShapeGeometry(shape))
        })
      })

      const centroid = feature.properties.centroid ?? feature.properties.center
      const projected = projection(centroid)
      regions.push({
        city: feature.properties.name,
        cityId: [projected?.[0] ?? 0, -(projected?.[1] ?? 0), depth + 0.1],
        shapes,
        shapeGeometries,
      })
    })

    const [mapTex, normalTex] = await Promise.all([
      loadTexture('/sc-datav/assets/sc_map.png', (tex) => {
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping
      }),
      loadTexture('/sc-datav/assets/sc_normal_map.png', (tex) => {
        tex.wrapS = tex.wrapT = THREE.RepeatWrapping
      }),
    ])

    const width = bbox.max.x - bbox.min.x
    const height = bbox.max.y - bbox.min.y

    regions.forEach((region) => {
      const cityGroup = new THREE.Group()
      cityGroup.userData.city = region.city

      // top surface with texture
      const topGeometry = new THREE.ShapeGeometry(region.shapes)
      const pos = topGeometry.attributes.position
      const uv: number[] = []
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i)
        const y = pos.getY(i)
        uv.push((x - bbox.min.x) / width, (y - bbox.min.y) / height)
      }
      topGeometry.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))

      const topMaterial = new THREE.MeshStandardMaterial({
        map: mapTex,
        normalMap: normalTex,
        side: THREE.DoubleSide,
      })
      const topMesh = new THREE.Mesh(topGeometry, topMaterial)
      topMesh.position.z = depth + 0.1
      topMesh.userData.city = region.city
      cityGroup.add(topMesh)
      cityMeshes.push(topMesh)

      // extruded side
      const extrudeGeometry = new THREE.ExtrudeGeometry(region.shapes, {
        depth,
        steps: 1,
        bevelEnabled: false,
      })
      const sideMaterial = new THREE.MeshStandardMaterial({
        transparent: true,
        opacity: 0,
        metalness: 0.2,
        roughness: 0.5,
        side: THREE.DoubleSide,
        color: '#f9f3e7',
      })
      const extrudeMesh = new THREE.Mesh(extrudeGeometry, sideMaterial)
      extrudeMesh.castShadow = true
      extrudeMesh.receiveShadow = true
      extrudeMesh.userData.city = region.city
      cityGroup.add(extrudeMesh)
      cityMeshes.push(extrudeMesh)

      // edges
      region.shapeGeometries.forEach((shapeGeometry) => {
        const edges = new THREE.EdgesGeometry(shapeGeometry)
        const line = new THREE.LineSegments(
          edges,
          new THREE.LineBasicMaterial({
            transparent: true,
            opacity: 0,
            color: '#ffffff',
          })
        )
        line.position.z = depth + 0.2
        cityGroup.add(line)
      })

      const info = cityData[region.city as keyof typeof cityData]
      let tooltip: CSS2DObject | undefined
      if (info) {
        const { group: bar, tooltip: cityTooltip } = createCityBar(region.city, info.population)
        bar.position.set(...region.cityId)
        cityGroup.add(bar)
        cityBars[region.city] = bar
        tooltip = cityTooltip
      }

      cityGroups[region.city] = {
        group: cityGroup,
        tooltip: tooltip ?? new CSS2DObject(document.createElement('div')),
        targetScaleZ: 1,
        targetZ: 0,
      }

      mapGroup.value?.add(cityGroup)
    })

    return projection
  }

  const createCityBar = (
    city: string,
    population: number
  ): { group: THREE.Group; tooltip: CSS2DObject } => {
    const group = new THREE.Group()
    group.userData.city = city

    const value = population
    const max = 1000
    const factor = 5
    const barHeight = 4 * factor * (value / max)
    const uColor1 = new THREE.Color(0xfbdf88)
    const uColor2 = new THREE.Color(0xea580c)

    // gradient box
    const boxGeometry = new THREE.BoxGeometry(0.1 * factor, 0.1 * factor, barHeight)
    boxGeometry.translate(0, 0, barHeight / 2)

    const boxMaterial = new THREE.MeshBasicMaterial({
      transparent: true,
      color: '#ffffff',
      opacity: 1,
      depthTest: false,
      fog: false,
    })

    boxMaterial.onBeforeCompile = (shader) => {
      shader.uniforms.uColor1 = { value: uColor1 }
      shader.uniforms.uColor2 = { value: uColor2 }
      shader.uniforms.uDir = { value: 2.0 }
      shader.uniforms.uSize = { value: barHeight }

      shader.vertexShader = shader.vertexShader.replace(
        'void main() {',
        `
          varying vec3 vPosition;
          void main() {
            vPosition = position;
        `
      )
      shader.fragmentShader = shader.fragmentShader.replace(
        'void main() {',
        `
          varying vec3 vPosition;
          uniform vec3 uColor1;
          uniform vec3 uColor2;
          uniform float uDir;
          uniform float uSize;
          void main() {
        `
      )
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
          #ifdef OPAQUE
          diffuseColor.a = 1.0;
          #endif
          #ifdef USE_TRANSMISSION
          diffuseColor.a *= transmissionAlpha + 0.1;
          #endif
          vec3 gradient = vec3(0.0);
          if (uDir == 1.0) {
            gradient = mix(uColor1, uColor2, vPosition.x / uSize);
          } else if (uDir == 2.0) {
            gradient = mix(uColor1, uColor2, vPosition.z / uSize);
          } else if (uDir == 3.0) {
            gradient = mix(uColor1, uColor2, vPosition.y / uSize);
          }
          outgoingLight = outgoingLight * gradient;
          gl_FragColor = vec4(outgoingLight, diffuseColor.a);
        `
      )
    }

    const box = new THREE.Mesh(boxGeometry, boxMaterial)
    box.position.z = barHeight / 2
    box.renderOrder = 5
    box.userData.city = city
    group.add(box)

    // huiguang planes
    loadTexture('/sc-datav/assets/huiguang.png').then((tex) => {
      tex.colorSpace = THREE.SRGBColorSpace
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping
      const planeGeometry = new THREE.PlaneGeometry(3.5, barHeight)
      const planeMaterial = new THREE.MeshBasicMaterial({
        transparent: true,
        color: uColor2,
        map: tex,
        opacity: 0.4,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      })
      const instanced = new THREE.InstancedMesh(planeGeometry, planeMaterial, 3)
      const object3D = new THREE.Object3D()
      const rotations = [0, 60, 120]
      rotations.forEach((deg, i) => {
        object3D.rotation.set(Math.PI / 2, (Math.PI / 180) * deg, 0)
        object3D.updateMatrix()
        instanced.setMatrixAt(i, object3D.matrix)
      })
      instanced.instanceMatrix.needsUpdate = true
      instanced.renderOrder = 10
      instanced.userData.city = city
      box.add(instanced)
    })

    // quan
    loadTexture('/sc-datav/assets/guangquan01.png').then((tex) => {
      tex.colorSpace = THREE.SRGBColorSpace
      const quan = new THREE.Mesh(
        new THREE.PlaneGeometry(5, 5),
        new THREE.MeshBasicMaterial({
          transparent: true,
          color: 0xffffff,
          map: tex,
          alphaMap: tex,
          opacity: 1,
          depthTest: false,
          blending: THREE.AdditiveBlending,
        })
      )
      quan.renderOrder = 6
      quan.userData.city = city
      group.add(quan)
      group.userData.quan = quan
    })

    // label
    const labelDiv = document.createElement('div')
    labelDiv.className = 'sc-map-label'
    labelDiv.textContent = city
    const label = new CSS2DObject(labelDiv)
    label.position.set(0, 0, barHeight + 0.2)
    group.add(label)

    // tooltip
    const info = cityData[city as keyof typeof cityData]
    const tooltipDiv = document.createElement('div')
    tooltipDiv.className = 'sc-map-tooltip'
    tooltipDiv.innerHTML = `
      <div class="sc-map-tooltip__name">${city}</div>
      <div class="sc-map-tooltip__row"><span>人口:</span><span>${info?.population ?? 0}万</span></div>
      <div class="sc-map-tooltip__row"><span>GDP:</span><span>${info?.gdp ?? ''}</span></div>
      <div class="sc-map-tooltip__row"><span>面积:</span><span>${info?.area ?? ''}</span></div>
    `
    const tooltip = new CSS2DObject(tooltipDiv)
    tooltip.position.set(0, 0, barHeight + 7)
    tooltip.visible = false
    group.add(tooltip)

    return { group, tooltip }
  }

  const drawHeatmap = (
    size: number,
    projection: ReturnType<typeof geoMercator>,
    heatmapData: HeatmapGeoJSON
  ) => {
    const container = document.createElement('div')
    container.style.position = 'absolute'
    container.style.top = '-9999px'
    container.style.left = '-9999px'
    document.body.appendChild(container)

    const radius = 10
    const heatmap = heatmapJs.create({
      container,
      gradient: {
        0.5: '#1fc2e1',
        0.6: '#24d560',
        0.7: '#9cd522',
        0.8: '#f1e12a',
        0.9: '#ffbf3a',
        1.0: '#ff0000',
      },
      blur: 1,
      radius,
      maxOpacity: 1,
      width: size,
      height: size,
    })

    const greymap = heatmapJs.create({
      container,
      gradient: {
        0.0: 'black',
        1.0: 'white',
      },
      blur: 1,
      radius,
      maxOpacity: 1,
      width: size,
      height: size,
    })

    const points = heatmapData.features.map((el) => {
      const [x = 0, y = 0] = projection(el.geometry.coordinates as [number, number]) ?? []
      return {
        x: Math.floor(x + size / 2),
        y: Math.floor(y + size / 2),
        value: el.properties.value,
      }
    })

    const max = 1000
    const min = 2000

    heatmap.setData({ max, min, data: points })
    greymap.setData({ max, min, data: points })

    const heatCanvas = heatmap._renderer.canvas
    const greyCanvas = greymap._renderer.canvas

    return { heatCanvas, greyCanvas, container }
  }

  let heatmapContainer: HTMLDivElement | null = null

  const buildHeatmap = async (
    projection: ReturnType<typeof geoMercator>,
    heatmapData: HeatmapGeoJSON
  ) => {
    const size = 500
    const { heatCanvas, greyCanvas, container } = drawHeatmap(size, projection, heatmapData)
    heatmapContainer = container

    const heatTexture = new THREE.CanvasTexture(heatCanvas)
    heatTexture.needsUpdate = true
    const greyTexture = new THREE.CanvasTexture(greyCanvas)
    greyTexture.needsUpdate = true

    const geometry = new THREE.PlaneGeometry(size, size, 300, 300)
    const material = new THREE.ShaderMaterial({
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      uniforms: {
        heatMap: { value: heatTexture },
        greyMap: { value: greyTexture },
        z_scale: { value: 4.0 },
        u_color: { value: new THREE.Color('#ffffff') },
        u_opacity: { value: 1.0 },
      },
      vertexShader: `
        varying vec2 vUv;
        uniform float z_scale;
        uniform sampler2D greyMap;
        void main() {
          vUv = uv;
          vec4 frgColor = texture2D(greyMap, uv);
          float height = z_scale * frgColor.a;
          vec3 transformed = vec3(position.x, position.y, height);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(transformed, 1.0);
        }
      `,
      fragmentShader: `
        #ifdef GL_ES
        precision highp float;
        #endif
        varying vec2 vUv;
        uniform sampler2D heatMap;
        uniform vec3 u_color;
        uniform float u_opacity;
        void main() {
          gl_FragColor = vec4(u_color, u_opacity) * texture2D(heatMap, vUv);
        }
      `,
    })

    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.z = 6 + 1
    mesh.renderOrder = 11
    heatGroup.value = new THREE.Group()
    heatGroup.value.add(mesh)
    mapGroup.value?.add(heatGroup.value)
  }

  interface CloudState {
    index: number
    position: THREE.Vector3
    rotation: number
    rotationFactor: number
    volume: number
    speed: number
    density: number
    growth: number
    opacity: number
    fade: number
    color: THREE.Color
    matrix: THREE.Matrix4
    dist: number
  }

  interface CloudMesh {
    group: THREE.Group
    mesh: THREE.InstancedMesh
    states: CloudState[]
    opacityAttr: THREE.BufferAttribute
  }

  let cloudMeshes: CloudMesh[] = []
  let cloud0: THREE.Group | null = null

  const createCloudMaterial = (texture: THREE.Texture) => {
    const material = new THREE.MeshLambertMaterial({
      transparent: true,
      map: texture,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    material.onBeforeCompile = (shader) => {
      shader.vertexShader = `attribute float cloudOpacity;\nvarying float vOpacity;\n${shader.vertexShader}`
      shader.vertexShader = shader.vertexShader.replace(
        '#include <fog_vertex>',
        '#include <fog_vertex>\nvOpacity = cloudOpacity;'
      )
      shader.fragmentShader = `varying float vOpacity;\n${shader.fragmentShader}`
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        '#include <opaque_fragment>\ngl_FragColor = vec4(outgoingLight, diffuseColor.a * vOpacity);'
      )
    }
    return material
  }

  const buildClouds = async () => {
    const texture = await loadTexture('/sc-datav/assets/cloud.png')
    texture.colorSpace = THREE.SRGBColorSpace
    const imageBounds: [number, number] = [texture.image?.width ?? 1, texture.image?.height ?? 1]
    const max = Math.max(imageBounds[0], imageBounds[1])
    const w = imageBounds[0] / max
    const h = imageBounds[1] / max

    cloudGroup.value = new THREE.Group()
    cloudMeshes = []

    const dummy = new THREE.Object3D()
    cloud0 = new THREE.Group()
    cloud0.position.set(100, 60, 20)
    cloudGroup.value.add(cloud0)

    const cloud1 = new THREE.Group()
    cloud1.position.set(-60, 60, 60)
    cloudGroup.value.add(cloud1)

    const configs = [
      { group: cloud0, bounds: [50, 10, 10] },
      { group: cloud1, bounds: [50, 10, 10] },
    ]

    configs.forEach(({ group, bounds }) => {
      const segments = 20
      const limit = 100
      const geometry = new THREE.PlaneGeometry(w, h)
      const opacities = new Float32Array(limit)
      geometry.setAttribute('cloudOpacity', new THREE.InstancedBufferAttribute(opacities, 1))

      const material = createCloudMaterial(texture)
      const mesh = new THREE.InstancedMesh(geometry, material, limit)
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      group.add(mesh)

      const states: CloudState[] = []
      let seed = Math.random()
      const random = () => {
        const x = Math.sin(seed++) * 10000
        return x - Math.floor(x)
      }

      for (let i = 0; i < segments; i++) {
        const bx = (random() * 2 - 1) * bounds[0]
        const by = (random() * 2 - 1) * bounds[1]
        const bz = (random() * 2 - 1) * bounds[2]
        const length =
          1 - Math.max(Math.abs(bx) / bounds[0], Math.abs(by) / bounds[1], Math.abs(bz) / bounds[2])
        const volume = Math.max(0.25, length) * 50

        const state: CloudState = {
          index: i,
          position: new THREE.Vector3(bx, by, bz),
          rotation: i * (Math.PI / segments),
          rotationFactor: Math.max(0.2, 0.5 * random()) * 0,
          volume,
          speed: 0,
          density: Math.max(0.5, random()),
          growth: 4,
          opacity: 0.5,
          fade: 50,
          color: new THREE.Color('#ffffff'),
          matrix: new THREE.Matrix4(),
          dist: 0,
        }
        states.push(state)

        dummy.position.copy(state.position)
        dummy.rotation.set(
          Math.random() * Math.PI,
          Math.random() * Math.PI,
          Math.random() * Math.PI
        )
        const s = volume / 10
        dummy.scale.set(s, s, s)
        dummy.updateMatrix()
        mesh.setMatrixAt(i, dummy.matrix)
        mesh.setColorAt(i, state.color)
        opacities[i] = state.opacity
      }

      mesh.count = segments
      mesh.instanceMatrix.needsUpdate = true
      geometry.attributes.cloudOpacity.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true

      cloudMeshes.push({
        group,
        mesh,
        states,
        opacityAttr: geometry.attributes.cloudOpacity as THREE.BufferAttribute,
      })
    })

    mapGroup.value?.add(cloudGroup.value)
  }

  const buildContactShadow = () => {
    const size = 512
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d')!
    const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
    gradient.addColorStop(0, 'rgba(0, 0, 0, 0.65)')
    gradient.addColorStop(0.3, 'rgba(0, 0, 0, 0.35)')
    gradient.addColorStop(0.6, 'rgba(0, 0, 0, 0.1)')
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0)')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, size, size)

    const texture = new THREE.CanvasTexture(canvas)
    const shadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(300, 300),
      new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        opacity: 1,
        depthWrite: false,
      })
    )
    shadowPlane.rotation.x = -Math.PI / 2
    shadowPlane.position.y = -0.05
    shadowPlane.renderOrder = -1
    mapGroup.value?.add(shadowPlane)
  }

  const buildBottom = async () => {
    const [gaoGuang1Tex, gridTex, gridBlackTex, rotationBorder1Tex, rotationBorder2Tex] =
      await Promise.all([
        loadTexture('/sc-datav/assets/gaoguang1.png', (tex) => {
          tex.colorSpace = THREE.SRGBColorSpace
          tex.wrapS = tex.wrapT = THREE.RepeatWrapping
        }),
        loadTexture('/sc-datav/assets/grid.png', (tex) => {
          tex.wrapS = tex.wrapT = THREE.RepeatWrapping
          tex.repeat.set(80, 80)
        }),
        loadTexture('/sc-datav/assets/gridBlack.png', (tex) => {
          tex.wrapS = tex.wrapT = THREE.RepeatWrapping
          tex.repeat.set(80, 80)
        }),
        loadTexture('/sc-datav/assets/rotationBorder1.png'),
        loadTexture('/sc-datav/assets/rotationBorder2.png'),
      ])

    const group = new THREE.Group()
    group.rotation.x = -Math.PI / 2
    group.position.y = -0.1

    // glow base
    group.add(
      new THREE.Mesh(
        new THREE.PlaneGeometry(300, 300),
        new THREE.MeshBasicMaterial({
          transparent: true,
          blending: THREE.NormalBlending,
          map: gaoGuang1Tex,
          color: '#fbdf88',
        })
      )
    )

    // rotating borders
    const border1 = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240),
      new THREE.MeshBasicMaterial({
        transparent: true,
        map: rotationBorder1Tex,
        color: '#fbdf88',
        opacity: 0.2,
        depthWrite: false,
        blending: THREE.NormalBlending,
      })
    )
    border1.position.z = 0.1
    border1.userData.rotationSpeed = 0.001
    group.add(border1)

    const border2 = new THREE.Mesh(
      new THREE.PlaneGeometry(225, 225),
      new THREE.MeshBasicMaterial({
        transparent: true,
        map: rotationBorder2Tex,
        color: '#fbdf88',
        opacity: 0.4,
        depthWrite: false,
        blending: THREE.NormalBlending,
      })
    )
    border2.position.z = 0.1
    border2.userData.rotationSpeed = -0.004
    group.add(border2)

    // grid base
    group.add(
      new THREE.Mesh(
        new THREE.PlaneGeometry(1000, 1000),
        new THREE.MeshBasicMaterial({
          transparent: true,
          map: gridTex,
          alphaMap: gridBlackTex,
          color: '#fbdf88',
          opacity: 0.1,
          depthWrite: false,
          blending: THREE.NormalBlending,
        })
      )
    )

    // expanding ring shader
    const ringMaterial = new THREE.MeshBasicMaterial({
      transparent: true,
      map: gridTex,
      alphaMap: gridBlackTex,
      color: '#ea580c',
      opacity: 0.5,
      depthWrite: false,
      blending: THREE.NormalBlending,
    })
    const uniforms = {
      uTime: { value: 0.0 },
      uSpeed: { value: 10.0 },
      uWidth: { value: 20.0 },
      uColor: { value: new THREE.Color(0xea580c) },
      uDir: { value: 2.0 },
    }
    ringMaterial.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, uniforms)
      shader.vertexShader = shader.vertexShader.replace(
        'void main() {',
        `
          varying vec3 vPosition;
          void main() {
            vPosition = position;
        `
      )
      shader.fragmentShader = shader.fragmentShader.replace(
        'void main() {',
        `
          uniform float uTime;
          uniform float uSpeed;
          uniform float uWidth;
          uniform vec3 uColor;
          uniform float uDir;
          varying vec3 vPosition;
          void main() {
        `
      )
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
          #ifdef OPAQUE
          diffuseColor.a = 1.0;
          #endif
          #ifdef USE_TRANSMISSION
          diffuseColor.a *= material.transmissionAlpha;
          #endif
          float r = uTime * uSpeed;
          float w = uTime * 5.0;
          if (w > uWidth) {
            w = uWidth;
          }
          vec2 center = vec2(0.0);
          float rDistance = distance(vPosition.xz, center);
          if (uDir == 2.0) {
            rDistance = distance(vPosition.xy, center);
          }
          if (rDistance > r && rDistance < r + 2.0 * w) {
            float per = 0.0;
            if (rDistance < r + w) {
              per = (rDistance - r) / w;
              outgoingLight = mix(outgoingLight, uColor, per);
              float alphaV = mix(0.0, diffuseColor.a, per);
              gl_FragColor = vec4(outgoingLight, alphaV);
            } else {
              per = (rDistance - r - w) / w;
              outgoingLight = mix(uColor, outgoingLight, per);
              float alphaV = mix(diffuseColor.a, 0.0, per);
              gl_FragColor = vec4(outgoingLight, alphaV);
            }
          } else {
            gl_FragColor = vec4(outgoingLight, 0.0);
          }
        `
      )
    }
    const ring = new THREE.Mesh(new THREE.PlaneGeometry(1000, 1000), ringMaterial)
    ring.position.z = 0.05
    ring.userData.uniforms = uniforms
    group.add(ring)

    bottomGroup.value = group
    mapGroup.value?.add(bottomGroup.value)
  }

  const handleResize = () => {
    if (!containerRef.value || !camera || !renderer || !labelRenderer) return
    const width = containerRef.value.clientWidth
    const height = containerRef.value.clientHeight
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    renderer.setSize(width, height)
    labelRenderer.setSize(width, height)
  }

  const handlePointerMove = (event: PointerEvent) => {
    if (!containerRef.value) return
    const rect = containerRef.value.getBoundingClientRect()
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1

    if (camera && cityMeshes.length) {
      raycaster.setFromCamera(pointer, camera)
      const intersects = raycaster.intersectObjects(cityMeshes, false)
      const cityHit = intersects.find(
        (item) => item.object.userData && typeof item.object.userData.city === 'string'
      )
      if (cityHit) {
        const city = cityHit.object.userData.city as string
        if (hoveredCity !== city) {
          if (hoveredCity && cityGroups[hoveredCity]) {
            cityGroups[hoveredCity].tooltip.visible = false
            cityGroups[hoveredCity].targetScaleZ = 1
            cityGroups[hoveredCity].targetZ = 0
          }
          hoveredCity = city
          cityGroups[city].tooltip.visible = true
          cityGroups[city].targetScaleZ = 1.5
          cityGroups[city].targetZ = 0.8
          document.body.style.cursor = 'pointer'
        }
      } else {
        if (hoveredCity && cityGroups[hoveredCity]) {
          cityGroups[hoveredCity].tooltip.visible = false
          cityGroups[hoveredCity].targetScaleZ = 1
          cityGroups[hoveredCity].targetZ = 0
        }
        hoveredCity = null
        document.body.style.cursor = 'auto'
      }
    }
  }

  const animate = () => {
    animationId = requestAnimationFrame(animate)

    controls?.update()

    const time = performance.now() * 0.001

    // city hover scale and position lerp
    Object.values(cityGroups).forEach(({ group, targetScaleZ, targetZ }) => {
      group.scale.z += (targetScaleZ - group.scale.z) * 0.1
      group.position.z += (targetZ - group.position.z) * 0.1
    })

    // quan rotation
    mapGroup.value?.traverse((obj) => {
      if (
        obj.userData &&
        obj.userData.city &&
        obj.geometry &&
        obj.geometry.type === 'PlaneGeometry'
      ) {
        obj.rotation.z += 0.02
      }
    })

    // bottom rotation and ring
    bottomGroup.value?.children.forEach((child) => {
      if (child.userData.rotationSpeed) {
        child.rotation.z += child.userData.rotationSpeed
      }
      if (child.userData.uniforms) {
        child.userData.uniforms.uTime.value += 0.016 * 10
        if (child.userData.uniforms.uTime.value > 100) {
          child.userData.uniforms.uTime.value = 0
        }
      }
    })

    // cloud slow rotation
    if (cloudGroup.value) {
      cloudGroup.value.rotation.y = Math.cos(time / 2) / 2
      cloudGroup.value.rotation.x = Math.sin(time / 2) / 2
    }
    if (cloud0) {
      cloud0.rotation.y -= 0.016 / 5
    }

    // cloud instances animation
    if (camera && cloudMeshes.length) {
      const cpos = camera.position
      const qat = new THREE.Quaternion()
      const dir = new THREE.Vector3(0, 0, 1)
      const translation = new THREE.Vector3()
      const rotation = new THREE.Quaternion()
      const scale = new THREE.Vector3()
      const cquat = camera.quaternion.clone()

      cloudMeshes.forEach(({ group, mesh, states, opacityAttr }) => {
        states.forEach((state) => {
          translation.copy(state.position)
          rotation
            .copy(cquat)
            .multiply(qat.setFromAxisAngle(dir, (state.rotation += 0.016 * state.rotationFactor)))
          const s =
            state.volume + ((1 + Math.sin(time * state.density * state.speed)) / 2) * state.growth
          scale.set(s, s, s)
          state.matrix.compose(translation, rotation, scale)
          const worldPos = group.localToWorld(translation.clone())
          state.dist = worldPos.distanceTo(cpos)
        })

        states.sort((a, b) => b.dist - a.dist)
        states.forEach((state, i) => {
          const opacity =
            state.opacity * (state.dist < state.fade - 1 ? state.dist / state.fade : 1)
          opacityAttr.setX(i, opacity)
          mesh.setMatrixAt(i, state.matrix)
        })
        opacityAttr.needsUpdate = true
        mesh.instanceMatrix.needsUpdate = true
      })
    }

    renderer?.render(scene!, camera!)
    labelRenderer?.render(scene!, camera!)
  }

  const playEntryAnimation = () => {
    if (!mapGroup.value || !camera) return

    const tl = gsap.timeline({
      onComplete: () => {
        mapPlayComplete.value = true
        store.setMapPlayComplete(true)
      },
    })

    tl.to(camera.position, {
      x: 60,
      y: 125,
      z: 160,
      duration: 2,
      ease: 'circ.out',
    })

    tl.to(mapGroup.value.scale, { x: 1, y: 1, z: 1, duration: 1, ease: 'circ.out' }, 2)

    mapGroup.value.traverse((obj) => {
      const mesh = obj as THREE.Mesh
      if (mesh.material) {
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
        materials.forEach((mat) => {
          if (mat.transparent && 'opacity' in mat) {
            tl.to(mat, { opacity: 1, duration: 1, ease: 'circ.out' }, 2)
          }
        })
      }
      if (obj instanceof THREE.LineSegments) {
        const mat = obj.material as THREE.Material
        if (mat.transparent && 'opacity' in mat) {
          tl.to(mat, { opacity: 1, duration: 1, ease: 'circ.out' }, 2)
        }
      }
    })
  }

  const buildScene = async () => {
    if (!scene) return

    mapGroup.value = new THREE.Group()
    mapGroup.value.rotation.x = -Math.PI / 2
    mapGroup.value.scale.set(1, 1, 0.01)
    mapGroup.value.position.x = 20
    scene.add(mapGroup.value)

    const { mapData, heatmapData } = await loadData()
    const projection = await buildBase(mapData)
    buildContactShadow()
    await buildHeatmap(projection, heatmapData)
    await buildClouds()
    await buildBottom()

    loaded.value = true
    playEntryAnimation()
  }

  const init = async () => {
    initRenderer()
    resizeHandler = handleResize
    pointerMoveHandler = handlePointerMove
    window.addEventListener('resize', resizeHandler)
    containerRef.value?.addEventListener('pointermove', pointerMoveHandler)
    await buildScene()
    animate()
  }

  const cleanup = () => {
    if (animationId) cancelAnimationFrame(animationId)
    if (resizeHandler) window.removeEventListener('resize', resizeHandler)
    if (pointerMoveHandler && containerRef.value) {
      containerRef.value.removeEventListener('pointermove', pointerMoveHandler)
    }
    if (heatmapContainer) {
      heatmapContainer.remove()
      heatmapContainer = null
    }

    controls?.dispose()
    renderer?.dispose()
    labelRenderer?.domElement.remove()
    renderer?.domElement.remove()

    scene?.traverse((object) => {
      const mesh = object as THREE.Mesh
      if (mesh.geometry) mesh.geometry.dispose()
      if (mesh.material) {
        const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
        materials.forEach((mat) => {
          Object.values(mat).forEach((value) => {
            if (value instanceof THREE.Texture) value.dispose()
          })
          mat.dispose()
        })
      }
    })

    store.reset()
  }

  onMounted(init)
  onUnmounted(cleanup)

  watch(
    () => store.cloud,
    (v) => {
      if (cloudGroup.value) cloudGroup.value.visible = v
    }
  )
  watch(
    () => store.bar,
    (v) => {
      Object.values(cityBars).forEach((bar) => {
        bar.visible = v
      })
    }
  )
  watch(
    () => store.rotation,
    (v) => {
      if (bottomGroup.value) bottomGroup.value.visible = v
    }
  )
  watch(
    () => store.heat,
    (v) => {
      if (heatGroup.value) heatGroup.value.visible = v
    }
  )

  return {
    loaded,
    mapPlayComplete,
  }
}
