import { defineStore } from 'pinia'

export interface Demo1State {
  mapPlayComplete: boolean
  cloud: boolean
  bar: boolean
  rotation: boolean
  heat: boolean
  mode: boolean
}

export const useDemo1Store = defineStore('demo1', {
  state: (): Demo1State => ({
    mapPlayComplete: false,
    cloud: true,
    bar: true,
    rotation: true,
    heat: true,
    mode: true,
  }),

  actions: {
    toggle(key: keyof Omit<Demo1State, 'toggle'>) {
      ;(this as unknown as Record<string, boolean>)[key] = !(
        this as unknown as Record<string, boolean>
      )[key]
    },
    reset() {
      this.mapPlayComplete = false
      this.cloud = true
      this.bar = true
      this.rotation = true
      this.heat = true
      this.mode = true
    },
    setMapPlayComplete(value: boolean) {
      this.mapPlayComplete = value
    },
  },
})
