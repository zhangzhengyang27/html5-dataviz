<template>
  <CesiumExampleScene
    :viewer-options="viewerOptions"
    @ready="onReady"
    @before-dispose="onBeforeDispose"
  />
</template>

<script setup lang="ts">
import CesiumExampleScene from '@cesium-examples/CesiumExampleScene.vue'
import { frameTileset } from '@cesium-examples/cesiumStageUtils'
import { onUnmounted } from 'vue'


const props = defineProps({
  example: {
    type: Object,
    default: () => ({})
  }
})

let Cesium: any = null
let viewer: any = null
let sweepShader: any = null
let preRenderListener: any = null

function viewerOptions(Cesium: any) {
  return {

    animation: false,//是否创建动画小器件，左下角仪表    

    baseLayerPicker: false,//是否显示图层选择器，右上角图层选择按钮

    baseLayer: Cesium.ImageryLayer.fromProviderAsync(Cesium.ArcGisMapServerImageryProvider.fromUrl('https://server.arcgisonline.com/arcgis/rest/services/World_Imagery/MapServer')),

    fullscreenButton: false,//是否显示全屏按钮，右下角全屏选择按钮

    timeline: false,//是否显示时间轴    

    infoBox: false,//是否显示信息框   

}
}

async function onReady(ctx: any) {
  Cesium = ctx.cesium
  viewer = ctx.viewer

  const FILE_HOST = props.example?.globals?.FILE_HOST || "/external-examples/3d-file-server/"
  const HOST = props.example?.globals?.HOST || "/external-examples/three-cesium-examples/"
  const GLOBAL_CONFIG = {
    getLayerUrl: () => 'https://server.arcgisonline.com/arcgis/rest/services/World_Imagery/MapServer',
    getFileUrl: (url: string) => FILE_HOST + url,
    ElMessage: (msg: any) => console.log('[ElMessage]', msg)
  }

  // house 是本站自带、带地理定位的建筑 tileset；test 资产是一块狭长地形，
  // 不适合作为“建筑扫描”示例的展示对象。
  const tileset = await Cesium.Cesium3DTileset.fromUrl('/external-examples/3d-file-server/3dtiles/house/tileset.json')
  
  viewer.scene.primitives.add(tileset)

  frameTileset(viewer, Cesium, tileset, { rangeFactor: 2.4, pitch: -0.35 })
  
  class SweepShader extends Cesium.CustomShader {
  
      constructor(opt: any = {}) {
          const { sweepColor = Cesium.Color.fromCssColorString('#2ba7ff'),
              mixColor1 = Cesium.Color.fromCssColorString('#071b2b'),
              mixColor2 = Cesium.Color.fromCssColorString('#0080ff')
          } = opt;
  
          super({
              vertexShaderText: `void vertexMain(VertexInput vsInput, inout czm_modelVertexOutput vsOutput) {
                  // 注意这里的uv，详情看本系列第一篇文章
                  v_uv = vec2(vsInput.attributes.positionMC.z / 30., vsInput.attributes.positionMC.z / 100.);
                }`,
              fragmentShaderText: `float random(vec2 st) {
  
                  return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
                }
                
                void fragmentMain(FragmentInput fsInput, inout czm_modelMaterial material) {
                  vec3 color = vec3(0);
                  vec3 originColor = mix(u_mix_color1, u_mix_color2, v_uv.y);
                  float t = fract(u_time * 2.) * 2.;
                  vec2 absUv = abs(v_uv - t);
                
                  vec2 st = v_uv * 15.;
                  vec2 ipos = floor(st + u_time * 5.);
                  float r = random(ipos)+.2;
                
                  float d = clamp(distance(0., absUv.y) / .2, 0., 1.);
                  float diffuse = dot(czm_sunDirectionEC, fsInput.attributes.normalEC);
                  diffuse = clamp(-diffuse, 0., .45);
                  color += originColor;
                  color = mix(u_sweep_color * r + u_sweep_color * .8, color, d);
                  material.diffuse = color;
                
                  material.emissive = vec3(diffuse) * (1. - d);
                }`,
              uniforms: {
                  u_sweep_color: {
                      value: sweepColor,
                      type: Cesium.UniformType.VEC3
                  },
                  u_mix_color1: {
                      value: mixColor1,
                      type: Cesium.UniformType.VEC3
                  },
                  u_mix_color2: {
                      value: mixColor2,
                      type: Cesium.UniformType.VEC3
                  },
                  u_time: {
                      value: 0, // initial value
                      type: Cesium.UniformType.FLOAT
                  },
  
              },
              varyings: {
                  v_selectedColor: Cesium.VaryingType.VEC3,
                  v_uv: Cesium.VaryingType.VEC2,
              },
          })
  
  
          this.sweepColor = sweepColor
          this.mixColor1 = mixColor1
          this.mixColor2 = mixColor2
      }
  }
  
  sweepShader = new SweepShader()
  tileset.customShader = sweepShader

  // 用场景 preRender 驱动 u_time，而不是在构造函数里起一条永不停的 rAF：
  // 后者在 Viewer 销毁后仍会每秒调用 60 次，切换示例时会累积多个循环。
  preRenderListener = () => sweepShader?.setUniform('u_time', performance.now() * 0.0001)
  viewer.scene.preRender.addEventListener(preRenderListener)
}

onUnmounted(() => {
  if (viewer && !viewer.isDestroyed() && preRenderListener) {
    viewer.scene.preRender.removeEventListener(preRenderListener)
  }
  preRenderListener = null
  sweepShader = null
})

function onBeforeDispose() {
  if (viewer && !viewer.isDestroyed()) {
    try {
      viewer.scene.preRender.removeEventListener(preRenderListener)
      viewer.entities.removeAll()
    } catch (e) {}
  }
  preRenderListener = null
  sweepShader = null
  Cesium = null
  viewer = null
}
</script>
