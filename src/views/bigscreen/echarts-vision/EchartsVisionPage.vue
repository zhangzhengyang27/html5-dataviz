<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import BigScreenContainer from '../components/BigScreenContainer.vue'
import BigScreenHeader from '../components/BigScreenHeader.vue'
import DatavPanel from '@/components/datav/DatavPanel.vue'
import DatavBorderBox from '@/components/datav/DatavBorderBox.vue'
import DatavDecorations from '@/components/datav/DatavDecorations.vue'
import TrendChart from './components/TrendChart.vue'
import SellerChart from './components/SellerChart.vue'
import MapChart from './components/MapChart.vue'
import RankChart from './components/RankChart.vue'
import HotChart from './components/HotChart.vue'
import StockChart from './components/StockChart.vue'

defineOptions({ name: 'EchartsVisionPage' })
const refreshTime = ref('')
let timer: number | null = null

function updateTime() {
  const now = new Date()
  refreshTime.value = `最后刷新时间：${now.toLocaleDateString()} ${now.toLocaleTimeString()}`
}

onMounted(() => {
  updateTime()
  timer = window.setInterval(updateTime, 1000)
})

onUnmounted(() => {
  if (timer) clearInterval(timer)
})
</script>

<template>
  <BigScreenContainer>
    <div class="w-full h-full flex flex-col relative overflow-hidden">
      <!-- 顶部标题 -->
      <BigScreenHeader title="电商平台数据可视化" />

      <!-- 刷新时间 -->
      <div class="refresh-time">
        {{ refreshTime }}
      </div>

      <!-- 主体内容区域 -->
      <main class="flex-1 min-h-0 px-4 pb-4 flex flex-col gap-4">
        <!-- 第一行：销量趋势 + 商家分布地图 + 商家销售统计 -->
        <div class="flex gap-4 flex-[1.2] min-h-0">
          <!-- 左侧：销量趋势 -->
          <div class="w-[30%] h-full">
            <DatavPanel title="销量趋势" :border-box="DatavBorderBox" class="h-full">
              <template #decoration>
                <DatavDecorations type="1" class="w-[100px]" />
              </template>
              <div class="w-full h-full">
                <TrendChart />
              </div>
            </DatavPanel>
          </div>

          <!-- 中间：商家分布地图 -->
          <div class="flex-1 h-full">
            <DatavPanel title="商家分布" :border-box="DatavBorderBox" class="h-full">
              <template #decoration>
                <DatavDecorations type="1" class="w-[100px]" />
              </template>
              <div class="w-full h-full">
                <MapChart />
              </div>
            </DatavPanel>
          </div>

          <!-- 右侧：商家销售统计 -->
          <div class="w-[22%] h-full">
            <DatavPanel title="商家销售统计" :border-box="DatavBorderBox" class="h-full">
              <template #decoration>
                <DatavDecorations type="1" class="w-[100px]" />
              </template>
              <div class="w-full h-full">
                <SellerChart />
              </div>
            </DatavPanel>
          </div>
        </div>

        <!-- 第二行：地区销售排行 + 热销商品占比 + 库存销量分析 -->
        <div class="flex gap-4 flex-1 min-h-0">
          <!-- 地区销售排行 -->
          <div class="w-[33%] h-full">
            <DatavPanel title="地区销售排行" :border-box="DatavBorderBox" class="h-full">
              <template #decoration>
                <DatavDecorations type="1" class="w-[100px]" />
              </template>
              <div class="w-full h-full">
                <RankChart />
              </div>
            </DatavPanel>
          </div>

          <!-- 热销商品占比 -->
          <div class="w-[33%] h-full">
            <DatavPanel title="热销商品占比" :border-box="DatavBorderBox" class="h-full">
              <template #decoration>
                <DatavDecorations type="1" class="w-[100px]" />
              </template>
              <div class="w-full h-full">
                <HotChart />
              </div>
            </DatavPanel>
          </div>

          <!-- 库存销量分析 -->
          <div class="w-[34%] h-full">
            <DatavPanel title="库存销量分析" :border-box="DatavBorderBox" class="h-full">
              <template #decoration>
                <DatavDecorations type="1" class="w-[100px]" />
              </template>
              <div class="w-full h-full">
                <StockChart />
              </div>
            </DatavPanel>
          </div>
        </div>
      </main>
    </div>
  </BigScreenContainer>
</template>

<style scoped>
/* 刷新时间显示 */
.refresh-time {
  position: absolute;
  top: 16px;
  right: 16px;
  padding: 8px 16px;
  background: linear-gradient(135deg, rgba(0, 212, 255, 0.1) 0%, rgba(37, 125, 255, 0.05) 100%);
  border: 1px solid rgba(0, 212, 255, 0.3);
  border-radius: 20px;
  backdrop-filter: blur(10px);
  font-family: monospace;
  font-size: 14px;
  color: #00f2ff;
  text-shadow: 0 0 8px rgba(0, 242, 255, 0.6);
  animation: refreshPulse 3s ease-in-out infinite;
  z-index: 10;
}

@keyframes refreshPulse {
  0%,
  100% {
    box-shadow: 0 0 12px rgba(0, 212, 255, 0.3);
  }
  50% {
    box-shadow: 0 0 20px rgba(0, 212, 255, 0.5);
  }
}
</style>
