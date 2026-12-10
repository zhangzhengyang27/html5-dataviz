/**
 * Cesium 示例共用的舞台辅助函数。
 *
 * 这些函数只处理“看得见”的共性问题：离线底图、3D Tiles 取景和地球视角。
 * 不封装具体业务动画，避免把各示例的教学点藏进工具函数里。
 */

/** 单张全球影像：在线 ArcGIS 被壳层重定向后也复用同一份资源，保证离线可跑。 */
export const OFFLINE_BASEMAP_URL =
  '/external-examples/3d-file-server/images/offlineLayer/world_img.jpg'

/**
 * 创建离线底图图层。
 *
 * 为什么用 SingleTileImageryProvider：示例库要求零外链，单张图足以充当背景板；
 * 代价是放大到城市级会模糊，因此只适合做底图，不适合做影像精度的教学示例。
 */
export function createOfflineBasemap(Cesium: any, url = OFFLINE_BASEMAP_URL) {
  return Cesium.ImageryLayer.fromProviderAsync(
    Promise.resolve(new Cesium.SingleTileImageryProvider({ url })),
  )
}

/**
 * 将相机对准 3D Tiles 的包围球。
 *
 * `viewBoundingSphere` 的 range 是相机到包围球中心的距离：传 0 会把相机放进
 * 模型内部（表现为整屏纯色或只剩天空），传过小则会穿模。这里统一按半径倍数
 * 取景，并保留一个可控的俯角，避免每个示例各写一套魔法数字。
 */
export function frameTileset(
  viewer: any,
  Cesium: any,
  tileset: any,
  options: { heading?: number; pitch?: number; rangeFactor?: number } = {},
) {
  const { heading = 0, pitch = -0.35, rangeFactor = 2.2 } = options
  const boundingSphere = tileset.boundingSphere
  if (!boundingSphere) return

  const radius = Math.max(boundingSphere.radius, 1)
  viewer.camera.viewBoundingSphere(
    boundingSphere,
    new Cesium.HeadingPitchRange(heading, pitch, radius * rangeFactor),
  )
}

/**
 * 把相机放到中国上空，供离线瓦片示例使用。
 *
 * 这些示例的本地瓦片通常只下载到 3~5 级；默认全球视角落在 0 级，瓦片不存在，
 * 地球会显示成纯蓝色球体。先落到有瓦片的层级，再让用户自由缩放。
 */
export function focusChina(
  viewer: any,
  Cesium: any,
  options: { height?: number; longitude?: number; latitude?: number } = {},
) {
  const { height = 3_000_000, longitude = 110.5, latitude = 29.36 } = options
  viewer.camera.setView({
    destination: Cesium.Cartesian3.fromDegrees(longitude, latitude, height),
  })
}
