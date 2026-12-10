<template>
  <CesiumExampleScene
    :viewer-options="viewerOptions"
    @ready="onReady"
    @before-dispose="onBeforeDispose"
  />
</template>

<script setup lang="ts">
import CesiumExampleScene from '@cesium-examples/CesiumExampleScene.vue'

const props = defineProps({
  example: {
    type: Object,
    default: () => ({})
  }
})

let Cesium: any = null
let viewer: any = null
let primitive: any = null

function viewerOptions(Cesium: any) {
  return {
    animation: false,
    baseLayerPicker: false,
    baseLayer: Cesium.ImageryLayer.fromProviderAsync(Cesium.ArcGisMapServerImageryProvider.fromUrl('https://server.arcgisonline.com/arcgis/rest/services/World_Imagery/MapServer')),
    fullscreenButton: false,
    timeline: false,
    infoBox: false
  }
}

function onReady(ctx: any) {
  Cesium = ctx.cesium
  viewer = ctx.viewer

  const FILE_HOST = props.example?.globals?.FILE_HOST || "/external-examples/3d-file-server/"
  const HOST = props.example?.globals?.HOST || "/external-examples/three-cesium-examples/"
  const GLOBAL_CONFIG = {
    getLayerUrl: () => 'https://server.arcgisonline.com/arcgis/rest/services/World_Imagery/MapServer',
    getFileUrl: (url: string) => FILE_HOST + url,
    ElMessage: (msg: any) => console.log('[ElMessage]', msg)
  }

  const defaultvs = `
    in vec3 position;
    in vec3 normal;
    out vec3 v_color;
    out vec3 v_normal;
    uniform int irow;
    void main(){
      float instanceId = float(gl_InstanceID);
      int rows = irow * irow;
      float dz = float(gl_InstanceID / rows);
      int sub = gl_InstanceID % rows;
      float dx = float(sub / irow);
      float dy = float(sub % irow);
      float d = 2560.;
      // 网格按 (dx, dy) 正向铺，若不平移半格，相机对准原点时只能看到东北角；
      // 这里把 x/y 各回退 irow/2 格，让整块网格以相机正下方为中心。
      float halfSpan = float(irow) * 0.5;
      vec3 tp = position + vec3(d * (dx - halfSpan), d * (dy - halfSpan), dz * d);
      // 颜色按网格边长归一，改小行数后颜色不会整体发黑
      v_color = vec3(dx, dy, dz) / max(float(irow), 1.);
      gl_Position = czm_projection  * czm_modelView * vec4( tp , 1. );
    }
  `
  const defaultfs = `
    uniform vec3 color;
    in vec3 v_color;
    out vec4 out_fragColor;
    void main(){
      out_fragColor=vec4( v_color , 1. );
    }
  `

  class GridPrimitive {
    modelMatrix: any
    drawCommand: any
    vs: any
    fs: any
    row: any
    uniformMap: any
    constructor(modelMatrix: any, vs: any, fs: any, row: any, uniformMap?: any) {
      this.modelMatrix = modelMatrix || Cesium.Matrix4.IDENTITY.clone()
      this.drawCommand = null
      this.vs = vs || defaultvs
      this.fs = fs || defaultfs
      this.row = row || 10
      this.uniformMap = uniformMap || {}
    }

    isDestroyed() {
      return false
    }

    createCommand(context: any) {
      const modelMatrix = this.modelMatrix
      const box = new Cesium.BoxGeometry({
        maximum: new Cesium.Cartesian3(250.0, 250.0, 250.0),
        minimum: new Cesium.Cartesian3(-250.0, -250.0, -250.0)
      })
      const geometry = Cesium.BoxGeometry.createGeometry(box)
      const attributeLocations = Cesium.GeometryPipeline.createAttributeLocations(geometry)
      const va = Cesium.VertexArray.fromGeometry({
        context: context,
        geometry: geometry,
        attributeLocations: attributeLocations,
        indexBuffer: Cesium.Buffer.createIndexBuffer({
          context: context,
          typedArray: geometry.indices,
          indexDatatype: Cesium.IndexDatatype.UNSIGNED_SHORT,
          usage: Cesium.BufferUsage.STATIC_DRAW
        })
      })

      const { vs, fs } = this
      const shaderProgram = Cesium.ShaderProgram.fromCache({
        context: context,
        vertexShaderSource: vs,
        fragmentShaderSource: fs,
        attributeLocations: attributeLocations
      })

      const row = this.row
      const instanceCount = row * row * row
      const uniformMap = this.uniformMap
      uniformMap.color = () => Cesium.Color.RED
      uniformMap.irow = () => row

      const renderState = Cesium.RenderState.fromCache({
        cull: { enabled: true, face: Cesium.CullFace.BACK },
        depthTest: { enabled: true }
      })

      this.drawCommand = new Cesium.DrawCommand({
        modelMatrix: modelMatrix,
        vertexArray: va,
        shaderProgram: shaderProgram,
        uniformMap: uniformMap,
        renderState: renderState,
        pass: Cesium.Pass.OPAQUE,
        instanceCount: instanceCount
      })
    }

    update(frameState: any) {
      if (!this.drawCommand) {
        this.createCommand(frameState.context)
      }
      frameState.commandList.push(this.drawCommand)
    }
  }

  const origin = Cesium.Cartesian3.fromDegrees(113, 33, 250 / 2)
  const modelMatrix = Cesium.Transforms.eastNorthUpToFixedFrame(origin)
  // 行数决定实例数（row³）：100 行是 100 万个盒子，headless 渲染直接卡死，
  // 真机也会掉到个位数帧率。32³ = 32,768 个实例足够演示实例化渲染。
  const row = 32

  primitive = new GridPrimitive(modelMatrix, null, null, row)
  viewer.scene.primitives.add(primitive)

  // 网格是 82km 见方的立方晶格：正上方俯视时高层方块离相机更近、投影更大，
  // 会糊成一圈放射状条纹；换成东南侧 100km 高、-28° 俯角的斜视，才能看清立体排布。
  viewer.camera.flyTo({
    destination: Cesium.Cartesian3.fromDegrees(114.5, 31.4, 120_000),
    orientation: {
      heading: Cesium.Math.toRadians(313),
      pitch: Cesium.Math.toRadians(-26),
      roll: 0.0
    }
  })
}

function onBeforeDispose() {
  if (viewer && !viewer.isDestroyed() && primitive) {
    try {
      viewer.scene.primitives.remove(primitive)
    } catch (e) {}
  }
  primitive = null
  Cesium = null
  viewer = null
}
</script>
