<!--
  业务数据可视化大屏主页面组件 (Business Dashboard Component)
  功能：展示外卖业务数据可视化大屏的完整页面布局，包含多个业务模块和数据展示组件
  特点：
    - 左侧展示用户相关统计数据（用户总数、年龄分布、设备统计、性别分布、骑手概况、热卖品类）
    - 右侧展示业务指标和地图数据（中心头部指标、国家分类、地图可视化、实时订单趋势、日程热力图、地区销售排行）
    - 使用响应式布局，自适应不同屏幕尺寸
    - 深色背景设计，适合数据可视化大屏展示
    - 支持数据实时更新和动画效果
-->
<template>
  <div class="w-full min-h-screen flex flex-col bg-[rgb(29,29,29)] text-white text-[48px]">
    <Loading v-if="!ready" class="flex-1 !h-auto">Loading...</Loading>

    <!-- 主内容区域 -->
    <Container v-else :options="{ width: 3840, height: 2160 }">
      <!-- 顶部头部区域 -->
      <div id="imooc-screen-container" class="flex flex-col w-full h-full">
        <div class="h-[167px] mt-2.5">
          <TopHeader />
        </div>

        <div class="w-full h-2.5 bg-[rgb(92,88,89)]"></div>

        <!-- 中心内容区域 -->
        <div class="flex flex-1 gap-5">
          <!-- 左侧面板 -->
          <div
            class="flex flex-col flex-[0_0_860px] w-[860px] h-full bg-[rgb(60,61,64)] box-border"
          >
            <!-- 用户总数统计 -->
            <div class="h-[330px] pb-5">
              <TotalUser
                :today-user="userData.userToday"
                :growth-last-day="Number(userData.userGrowthLastDay) || 0"
                :growth-last-month="Number(userData.userGrowthLastMonth) || 0"
              />
            </div>

            <!-- 平均年龄统计 -->
            <div class="h-[340px] pb-5">
              <AverageAge :data="ageData" :avg-age="Number(userData.averageAge) || 0" />
            </div>

            <!-- 设备统计 -->
            <div class="h-[290px] pb-5">
              <TotalDevice :data="deviceData" />
            </div>

            <!-- 性别统计 -->
            <div class="h-[250px] pb-5">
              <TotalGender :data="userData.gender" />
            </div>

            <!-- 骑手概况（折线图） -->
            <div class="h-[385px] pb-5">
              <TotalRider :data="userData.rider" />
            </div>

            <!-- 热卖品类（柱状图） -->
            <div class="h-[385px] pb-5">
              <HotCategory :data="userData.category" />
            </div>
          </div>

          <!-- 右侧面板 -->
          <div class="flex flex-col flex-1 h-full max-w-[2960px] overflow-hidden">
            <!-- 中心头部指标 -->
            <div class="h-[206px] mb-5">
              <CenterHeader :data="userData" />
            </div>

            <!-- 地区分类选择器 -->
            <div class="h-12 mb-5">
              <CategorySelector :data="['ALL', '北京', '上海', '深圳', '杭州', '南京', '武汉']" />
            </div>

            <!-- 底部内容区域 -->
            <div class="flex flex-1 gap-5">
              <!-- 左侧内容 -->
              <div class="flex flex-col w-[1917px]">
                <!-- 地图可视化 -->
                <div class="h-[999px]">
                  <ChinaMap :data="mapData" />
                </div>

                <!-- 订单指标分类选择器 -->
                <div class="h-20 pt-2.5 box-border">
                  <CategorySelector
                    :data="['订单量', '销售额', '用户数', '退单量']"
                    :color="['rgb(178, 209, 126)', 'rgb(116, 166, 49)']"
                  />
                </div>

                <!-- 实时订单趋势图（带边框装饰） -->
                <div class="h-[350px] mt-2.5">
                  <div
                    class="w-full h-full p-[5px] bg-[rgb(66,68,70)] rounded-[10px] shadow-[10px_10px_10px_rgba(0,0,0,0.3)] box-border"
                  >
                    <OrderTrendChart :data="realTimeOrder" />
                  </div>
                </div>

                <!-- 日程日历热力图 -->
                <div class="h-[220px] mt-2.5">
                  <ScheduleView />
                </div>
              </div>

              <!-- 右侧内容 -->
              <div class="flex flex-col flex-1 min-w-0 overflow-hidden">
                <!-- 地区销售计划列表 -->
                <div class="w-full h-[999px] box-border">
                  <AreaSalesComparison :data="userData.areaSales" />
                </div>

                <!-- 地区商家销售排行 -->
                <div class="w-full h-[650px] mt-2.5">
                  <AreaMerchantRanking :data="userData.areaTop" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Container>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useMapGeoJson } from '@/composables/useMapGeoJson'
import Loading from '@/components/datav/DatavLoading.vue'
import Container from '@/components/datav/DatavContainer.vue'
import TopHeader from './components/TopHeader.vue'
import TotalUser from './components/TotalUser.vue'
import AverageAge from './components/AverageAge.vue'
import TotalDevice from './components/TotalDevice.vue'
import ChinaMap from './components/ChinaMap.vue'
import TotalGender from './components/TotalGender.vue'
import TotalRider from './components/TotalRider.vue'
import HotCategory from './components/HotCategory.vue'
import CenterHeader from './components/CenterHeader.vue'
import CategorySelector from './components/CategorySelector.vue'
import OrderTrendChart from './components/OrderTrendChart.vue'
import ScheduleView from './components/ScheduleView.vue'
import AreaSalesComparison from './components/AreaSalesComparison.vue'
import AreaMerchantRanking from './components/AreaMerchantRanking.vue'
import useScreenData from '@/composables/useScreenData'

/** 数据加载状态 */
const ready = ref(false)

/** 使用数据管理 Hook */
const {
  todayUser,
  growthLastDay,
  growthLastMonth,
  averageAge,
  ageData,
  deviceData,
  genderData,
  riderData,
  hotCategoryData,
  headerData,
  areaSales,
  areaTop,
} = useScreenData()

/**
 * 用户数据对象
 * 适配组件期望的数据结构
 */
const userData = computed(() => {
  const baseData = {
    userToday: todayUser.value,
    userGrowthLastDay: growthLastDay.value,
    userGrowthLastMonth: growthLastMonth.value,
    averageAge: averageAge.value,
    gender: genderData.value,
    rider: riderData.value,
    category: hotCategoryData.value,
    areaSales: areaSales.value,
    areaTop: areaTop.value,
  }

  // 合并 headerData，但确保 areaSales 和 areaTop 不被覆盖
  return {
    ...headerData.value,
    ...baseData,
  }
})

/**
 * 实时订单数据
 * 包含日期和订单数量数据
 */
const realTimeOrder = ref<{ date: string[]; data: number[] }>({
  date: [],
  data: [],
})

/**
 * 地图数据（GeoJSON）
 */
const { geoJson: mapData, load: loadMapData } = useMapGeoJson(
  'china',
  '/echarts-data/data/asset/geo/china.json',
  // 本地兜底（原为 geo.datav.aliyun.com 外链，内网/离线不可用）
  '/map-geojson/china.json'
)

/**
 * 初始化实时订单数据
 * 从 JSON 文件或生成模拟数据
 */
const initRealTimeOrderData = async () => {
  try {
    // 尝试从本地数据文件加载
    const response = await fetch('/screen/data.json')
    if (!response.ok) throw new Error(`/screen/data.json ${response.status}`)
    const data = (await response.json()) as {
      orderUserTrendAxis?: string[]
      orderUserTrend?: number[]
    }

    if (data.orderUserTrendAxis && data.orderUserTrend) {
      // 使用实际数据
      realTimeOrder.value = {
        date: data.orderUserTrendAxis,
        data: data.orderUserTrend,
      }
    } else {
      // 如果没有数据，生成模拟数据
      generateMockOrderData()
    }
  } catch (e) {
    // 静态站无 /screen/data.json（原后端数据接缝），回退 mock；落日志便于诊断，不再静默吞错
    console.warn('[business] 实时订单数据加载失败，回退模拟数据:', e)
    generateMockOrderData()
  }
}

/**
 * 生成模拟的实时订单数据
 */
const generateMockOrderData = () => {
  const hours = []
  const orders = []

  // 生成24小时的数据
  for (let i = 0; i < 24; i++) {
    const hour = String(i).padStart(2, '0') + ':00'
    hours.push(hour)
    // 生成模拟订单数据（使用正弦波模拟订单量变化）
    const baseValue = 20000
    const variation = Math.sin((i / 24) * Math.PI * 2) * 5000
    const random = (Math.random() - 0.5) * 2000
    orders.push(Math.floor(baseValue + variation + random))
  }

  realTimeOrder.value = {
    date: hours,
    data: orders,
  }
}

const initData = async () => {
  ready.value = false
  try {
    // 并行加载地图数据和订单数据
    await Promise.all([loadMapData(), initRealTimeOrderData()])
  } catch {
    // 错误已在各自加载逻辑中处理
  } finally {
    ready.value = true
  }
}

onMounted(() => {
  initData()
})
</script>
