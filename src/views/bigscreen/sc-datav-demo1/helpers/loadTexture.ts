import * as THREE from 'three'

export default function loadTexture(
  url: string,
  onLoad?: (texture: THREE.Texture) => void
): Promise<THREE.Texture> {
  return new Promise((resolve, reject) => {
    new THREE.TextureLoader().load(
      url,
      (tex) => {
        onLoad?.(tex)
        resolve(tex)
      },
      undefined,
      reject
    )
  })
}
