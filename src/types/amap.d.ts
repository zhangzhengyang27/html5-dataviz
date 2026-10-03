declare namespace AMap {
  class LngLat {
    constructor(lng: number, lat: number)
  }

  class Pixel {
    constructor(x: number, y: number)
  }

  class Marker {
    constructor(opts?: { position?: LngLat; content?: string; offset?: Pixel })
  }

  class Map {
    constructor(container: HTMLElement | null, opts?: Record<string, unknown>)
    add(markers: Marker[]): void
    remove(overlays: unknown[]): void
  }

  class DistrictSearch {
    constructor(opts?: Record<string, unknown>)
    search(
      keyword: string,
      callback: (status: string, result: { districtList: { boundaries: number[][][] }[] }) => void
    ): void
  }

  namespace TileLayer {
    class Satellite {
      constructor()
    }
    class RoadNet {
      constructor()
    }
  }
}

interface Window {
  AMap: typeof AMap
}
