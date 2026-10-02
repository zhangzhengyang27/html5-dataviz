import { ref, computed, reactive } from 'vue'
import { defineStore } from 'pinia'

interface IndexConfig {
  leftBottomSwiper: boolean
  rightBottomSwiper: boolean
}

interface SettingData {
  isScale: boolean
}

export const useSettingStore = defineStore('setting', () => {
  const settingShow = ref(false)
  const isScale = ref(true)
  const indexConfig = ref<IndexConfig>({
    leftBottomSwiper: true,
    rightBottomSwiper: true,
  })
  const defaultOption = ref({
    step: 4,
    hover: true,
    wheel: false,
    openWatch: true,
    direction: 1,
    limitScrollNum: 4,
    singleHeight: 0,
    singleWidth: 0,
    singleWaitTime: 3000,
  })
  const setSettingShow = (flag: boolean) => {
    settingShow.value = flag
  }
  const setIsScale = (flag: boolean) => {
    isScale.value = flag
    setSettingData()
  }
  const setIndexConfig = (config: IndexConfig) => {
    indexConfig.value = config
    localStorage.setItem('dawei-indexConfig', JSON.stringify(indexConfig.value))
  }
  const initSetting = () => {
    const settingData: string | null = localStorage.getItem('dawei-settingData')
    if (settingData) {
      const parsed: SettingData = JSON.parse(settingData)
      setIsScale(parsed.isScale)
    }
    const settingIndexConfig: string | null = localStorage.getItem('dawei-indexConfig')
    if (settingIndexConfig) {
      const parsed: IndexConfig = JSON.parse(settingIndexConfig)
      setIndexConfig(parsed)
    }
  }
  const setSettingData = () => {
    localStorage.setItem(
      'dawei-settingData',
      JSON.stringify({
        isScale: isScale.value,
      })
    )
  }
  return {
    settingShow,
    setSettingShow,
    isScale,
    setIsScale,
    initSetting,
    setSettingData,
    defaultOption,
    indexConfig,
    setIndexConfig,
  }
})
