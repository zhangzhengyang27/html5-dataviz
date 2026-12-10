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
let lensFlareStage: any = null

function viewerOptions(Cesium: any) {
  return {
    showGroundAtmosphere: false,
    depthTestAgainstTerrain: true,
    baseLayerPicker: false, // 是否显示图层选择器，右上角图层选择按钮
    baseLayer: Cesium.ImageryLayer.fromProviderAsync(Cesium.ArcGisMapServerImageryProvider.fromUrl('https://server.arcgisonline.com/arcgis/rest/services/World_Imagery/MapServer')),
    dynamicAtmosphereLightingFromSun: false,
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

  async function addLigh() {
    // 重写为“屏幕空间太阳光晕 + 六边形鬼影”：
    // 原稿用 czm_unpackDepth 读 czm_globeDepthTexture，深度纹理是单通道值，解包后
    // 基本恒为 0，条件分支永远走“输出原场景”，整页看不到任何光晕。
    // 这里不再依赖深度：太阳在相机背后就跳过，否则按屏幕坐标叠加光晕。
    const fragmentShader = `
        uniform sampler2D colorTexture;
        in vec2 v_textureCoordinates;

        // 六边形光斑（模拟镜头光圈叶片）
        float hexShape(vec2 p) {
            float a = atan(p.y, p.x);
            float b = 6.2831853 / 6.0;
            float r = length(p);
            return smoothstep(0.5, 0.48, cos(floor(0.5 + a / b) * b - a) * r);
        }

        void main() {
            vec4 sceneColor = texture(colorTexture, v_textureCoordinates);

            // 太阳放到眼坐标：z > 0 表示在相机背后，直接透传
            vec4 sunEC = czm_view * vec4(czm_sunPositionWC, 1.0);
            if (sunEC.z > 0.0) {
                out_FragColor = sceneColor;
                return;
            }

            vec4 sunWindow = czm_eyeToWindowCoordinates(sunEC);
            float aspect = czm_viewport.z / czm_viewport.w;

            vec2 uv = gl_FragCoord.xy / czm_viewport.zw - 0.5;
            uv.x *= aspect;
            vec2 sun = sunWindow.xy / czm_viewport.zw - 0.5;
            sun.x *= aspect;

            vec2 d = uv - sun;
            float dist = max(length(d), 1e-4);

            vec3 tint = vec3(1.0, 0.58, 0.28);
            // 亮核 + 柔光衰减
            float core = 0.010 / dist;
            float halo = 0.0008 / pow(dist, 1.5);
            vec3 color = tint * (core * 0.5 + halo);

            // 沿“太阳—画面中心”的轴线排布六边形鬼影
            for (int i = 1; i <= 4; i++) {
                vec2 ghost = sun * (1.0 - 0.42 * float(i));
                float radius = 0.018 + 0.010 * float(i);
                float hex = hexShape((uv - ghost) / radius * 2.4);
                color += vec3(0.28, 0.46, 0.85) * hex * (0.14 / float(i));
            }

            // 横向拉丝光条
            color += vec3(0.55, 0.72, 1.0) * 0.18 * exp(-abs(d.y) * 70.0) * exp(-abs(d.x) * 1.2);

            // 画面边缘淡出，避免整屏泛白
            float vignette = smoothstep(0.9, 0.15, length(uv));
            out_FragColor = vec4(sceneColor.rgb + color * vignette, 1.0);
        }
      `;
    const postProcessStage = new Cesium.PostProcessStage({
      fragmentShader: fragmentShader,
    });
    lensFlareStage = postProcessStage
    viewer.scene.postProcessStages.add(postProcessStage);
  }

  viewer._cesiumWidget._creditContainer.style.display = "none";
  viewer.scene.globe.enableLighting = false;
  viewer.scene.sun.show = false;
  viewer.scene.moon.show = false;
  viewer.shadows = false;
  viewer.scene.skyAtmosphere.show = true;
  viewer._cesiumWidget._creditContainer.style.display = "none"
  /**
   * 把相机对准一个“低角度太阳”的时刻。
   *
   * 光晕是后处理，只在太阳进入视口时才有像素；原稿把相机朝向钉死却用真实时间，
   * 太阳跑到镜头背后或地平线以下时整页只剩天空。这里在一天内按 10 分钟步长
   * 搜索太阳高度角接近 8° 的时刻（清晨/黄昏），再把相机朝向算到太阳方位上，
   * 既保留贴地看地平线的构图，又保证光晕一定出现在画面里。
   */
  function faceLowSun() {
    if (!Cesium.Simon1994PlanetaryPositions || !Cesium.Transforms.computeIcrfToFixedMatrix) return
    const cameraPosition = viewer.camera.positionWC
    const enu = Cesium.Transforms.eastNorthUpToFixedFrame(cameraPosition)
    const inverseEnu = Cesium.Matrix4.inverseTransformation(enu, new Cesium.Matrix4())
    const baseTime = viewer.clock.currentTime

    const evaluate = (offsetHours: number) => {
      const time = Cesium.JulianDate.addHours(baseTime, offsetHours, new Cesium.JulianDate())
      const icrfToFixed = Cesium.Transforms.computeIcrfToFixedMatrix(time, new Cesium.Matrix3())
      if (!icrfToFixed) return null
      const sunInertial = Cesium.Simon1994PlanetaryPositions.computeSunPositionInEarthInertialFrame(
        time,
        new Cesium.Cartesian3(),
      )
      const sunFixed = Cesium.Matrix3.multiplyByVector(icrfToFixed, sunInertial, new Cesium.Cartesian3())
      const local = Cesium.Matrix4.multiplyByPointAsVector(inverseEnu, sunFixed, new Cesium.Cartesian3())
      const heading = Math.atan2(local.x, local.y)
      const pitch = Math.atan2(local.z, Math.hypot(local.x, local.y))
      // 只要地平线以上 2°~20° 的太阳；低于地平线直接淘汰
      const valid = pitch > Cesium.Math.toRadians(2) && pitch < Cesium.Math.toRadians(20)
      return { time, heading, pitch, valid, score: Math.abs(pitch - Cesium.Math.toRadians(8)) }
    }

    let best: any = null
    for (let offsetHours = 0; offsetHours < 24; offsetHours += 1 / 6) {
      const candidate = evaluate(offsetHours)
      if (candidate?.valid && (!best || candidate.score < best.score)) best = candidate
    }
    if (!best) return

    viewer.clock.currentTime = best.time
    // 相机朝向太阳，太阳略高于画面中心，下方仍保留地面与地平线
    viewer.camera.setView({
      destination: cameraPosition,
      orientation: {
        heading: best.heading,
        pitch: best.pitch - Cesium.Math.toRadians(4),
        roll: 0,
      },
    })
  }

  // 固定机位（原稿坐标）：先落位，faceLowSun 才有真实的观测点算太阳方位
  viewer.camera.setView({
    destination: new Cesium.Cartesian3(-2358297.6507743318, 4228376.427784441, 4174357.5367739797),
    orientation: {
      heading: 4.136152079327102,
      pitch: -0.1507722677698775,
      roll: 6.282377463720871
    }
  })

  // computeIcrfToFixedMatrix 在 onReady 阶段可能还没初始化完（返回 undefined），
  // 放到首帧渲染之后再算，保证能拿到 ICRF→固定系矩阵。
  setTimeout(() => {
    faceLowSun()
    addLigh()
  }, 800);
}

function onBeforeDispose() {
  if (lensFlareStage && viewer && !viewer.isDestroyed()) {
    try {
      viewer.scene.postProcessStages.remove(lensFlareStage)
    } catch (e) {}
    lensFlareStage = null
  }
  if (viewer && !viewer.isDestroyed()) {
    try {
      viewer.entities.removeAll()
    } catch (e) {}
  }
  Cesium = null
  viewer = null
}
</script>
