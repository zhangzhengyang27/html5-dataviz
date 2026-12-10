<template>
  <CesiumExampleScene
    :viewer-options="viewerOptions"
    @ready="onReady"
    @before-dispose="onBeforeDispose"
  />
</template>

<script setup lang="ts">
import CesiumExampleScene from '@cesium-examples/CesiumExampleScene.vue'
import { createOfflineBasemap, focusChina } from '@cesium-examples/cesiumStageUtils'
import { TDT_TOKEN, mountOnlineServiceHint, TDT_HINT_TEXT } from '@cesium-examples/cesium-examples/cesiumConstants.js'


const props = defineProps({
  example: {
    type: Object,
    default: () => ({})
  }
})

let Cesium: any = null
let viewer: any = null

function viewerOptions(Cesium: any) {
  return {
    animation: false,//是否创建动画小器件，左下角仪表    
    baseLayerPicker: false,//是否显示图层选择器，右上角图层选择按钮
    fullscreenButton: false,//是否显示全屏按钮，右下角全屏选择按钮
    imageryProvider: false,
    geocoder: false,//是否显示geocoder小器件，右上角查询按钮    
    homeButton: false,//是否显示Home按钮，右上角home按钮 
    sceneMode: Cesium.SceneMode.SCENE3D,//初始场景模式
    sceneModePicker: false,//是否显示3D/2D选择器，右上角按钮 
    navigationHelpButton: false,//是否显示右上角的帮助按钮  
    selectionIndicator: false,//是否显示选取指示器组件   
    timeline: false,//是否显示时间轴    
    infoBox: false,//是否显示信息框   
    scene3DOnly: true,//如果设置为true，则所有几何图形以3D模式绘制以节约GPU资源  
    orderIndependentTranslucency: false, //是否启用无序透明
    contextOptions: { webgl: { alpha: true } },
    skyBox: new Cesium.SkyBox({ show: false })
}
}

function onReady(ctx: any) {
  Cesium = ctx.cesium
  viewer = ctx.viewer

  // 天地图为在线服务教学点：无 token 时挂降级提示并跳过（零在线请求）
  if (!TDT_TOKEN) {
    mountOnlineServiceHint(ctx.viewer?.container, TDT_HINT_TEXT)
    viewer.imageryLayers.add(createOfflineBasemap(Cesium))
    // 降级时落到中国上空 6,000km：默认全球视角只剩一个蓝色小球，而更低高度
    // 会把单张离线底图放大成糊泥（天地图在线瓦片不走这条分支）
    focusChina(viewer, Cesium, { height: 6_000_000 })
    return
  }

  const FILE_HOST = props.example?.globals?.FILE_HOST || "/external-examples/3d-file-server/"
  const HOST = props.example?.globals?.HOST || "/external-examples/three-cesium-examples/"
  const GLOBAL_CONFIG = {
    getLayerUrl: () => 'https://server.arcgisonline.com/arcgis/rest/services/World_Imagery/MapServer',
    getFileUrl: (url: string) => FILE_HOST + url,
    ElMessage: (msg: any) => console.log('[ElMessage]', msg)
  }

  // 加载天地图wmts
  var _layer = 'vec';
  var token = TDT_TOKEN;
  var maxLevel = 18;
  var matrixIds = new Array(maxLevel);
  for (var z = 0; z <= maxLevel; z++) {
      matrixIds[z] = (z + 1).toString();
  }
  var _url = 'https://t{s}.tianditu.gov.cn/' + _layer + '_c/wmts?service=WMTS&version=1.0.0&request=GetTile&tilematrix={TileMatrix}&layer=' + _layer + '&style={style}&tilerow={TileRow}&tilecol={TileCol}&tilematrixset={TileMatrixSet}&format=tiles&tk=' + token;
  var wmts = new Cesium.WebMapTileServiceImageryProvider({
      url: _url,
      layer: _layer,
      credit: 'opts.credit',
      style: 'default',
      format: 'tiles',
      tileMatrixSetID: 'c',
      subdomains: ['0', '1', '2', '3', '4', '5', '6', '7'],
      tileMatrixLabels: matrixIds,
      tilingScheme: new Cesium.GeographicTilingScheme(), //WebMercatorTilingScheme、GeographicTilingScheme
      maximumLevel: maxLevel
  });
  viewer.imageryLayers.addImageryProvider(wmts)
  // 天地图矢量瓦片从 3,000km 看中国才读得出路网层级
  focusChina(viewer, Cesium, { height: 3_000_000 })
}

function onBeforeDispose() {
  if (viewer && !viewer.isDestroyed()) {
    try {
      viewer.entities.removeAll()
    } catch (e) {}
  }
  Cesium = null
  viewer = null
}
</script>
