<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import BigScreenContainer from '../components/BigScreenContainer.vue'
import BigScreenHeader from '../components/BigScreenHeader.vue'
import DatavPanel from '@/components/datav/DatavPanel.vue'
import DatavBorderBox from '@/components/datav/DatavBorderBox.vue'
import DatavDecorations from '@/components/datav/DatavDecorations.vue'

import OrderCategoryChart from './components/OrderCategoryChart.vue'
import ComplaintRankingChart from './components/ComplaintRankingChart.vue'
import WorldMapChart from './components/WorldMapChart.vue'
import ComplaintKeywordsChart from './components/ComplaintKeywordsChart.vue'
import BalanceChart from './components/BalanceChart.vue'

defineOptions({ name: 'SalesAnalysisPage' })
interface MerchantOrder {
  rank: number
  name: string
  category: string
  ratio: string
}

const merchantOrders = ref<MerchantOrder[]>([
  { rank: 1, name: '阿斯丹丹', category: '服装', ratio: '20%' },
  { rank: 2, name: '阿斯丹丹', category: '化妆品', ratio: '10%' },
  { rank: 3, name: '阿斯丹丹', category: '小吃', ratio: '10%' },
  { rank: 4, name: '阿斯丹丹', category: '生活用品', ratio: '10%' },
  { rank: 5, name: '阿斯丹丹', category: '美妆用品', ratio: '15%' },
  { rank: 6, name: '孩子王', category: '儿童用品', ratio: '19%' },
])

const currentTime = ref('')
let timer: number | null = null

function updateTime() {
  const now = new Date()
  currentTime.value = now.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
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
    <div
      class="w-full h-full flex flex-col relative overflow-hidden bg-gradient-to-br from-[#0b1530] via-[#0d1a3a] to-[#0b1530]"
    >
      <!-- 背景装饰 -->
      <div class="absolute inset-0 pointer-events-none">
        <div
          class="absolute top-0 left-1/4 w-[500px] h-[500px] bg-[#1759c7]/5 rounded-full blur-3xl"
        ></div>
        <div
          class="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-[#00f2ff]/5 rounded-full blur-3xl"
        ></div>
      </div>

      <!-- 顶部标题 -->
      <BigScreenHeader title="销售大数据分析" />

      <!-- 主体内容区域 -->
      <main class="flex-1 min-h-0 px-5 pb-5 flex gap-4 relative z-10">
        <!-- 左侧区域 -->
        <div class="w-[26%] h-full flex flex-col gap-4">
          <!-- 订单品类占比 -->
          <DatavPanel title="订单品类占比" :border-box="DatavBorderBox" class="flex-1 min-h-0">
            <template #decoration>
              <DatavDecorations type="1" class="w-[100px]" />
            </template>
            <div class="h-full">
              <OrderCategoryChart />
            </div>
          </DatavPanel>

          <!-- 投诉排名 -->
          <DatavPanel title="投诉排名" :border-box="DatavBorderBox" class="flex-1 min-h-0">
            <template #decoration>
              <DatavDecorations type="1" class="w-[100px]" />
            </template>
            <div class="h-full">
              <ComplaintRankingChart />
            </div>
          </DatavPanel>
        </div>

        <!-- 中间区域 -->
        <div class="flex-1 flex flex-col gap-4 min-w-0">
          <!-- 世界地图 -->
          <DatavPanel title="" :border-box="DatavBorderBox" class="flex-[1.6] min-h-0">
            <template #decoration>
              <DatavDecorations type="1" class="w-[100px]" />
            </template>
            <div class="h-full">
              <WorldMapChart />
            </div>
          </DatavPanel>

          <!-- 商家订单表格 -->
          <DatavPanel title="商家订单" :border-box="DatavBorderBox" class="flex-1 min-h-0">
            <template #decoration>
              <DatavDecorations type="1" class="w-[100px]" />
            </template>
            <div class="h-full overflow-hidden">
              <table class="w-full">
                <thead>
                  <tr class="table-header-row">
                    <th>排名</th>
                    <th>商家名称</th>
                    <th>商品种类</th>
                    <th>消费占比</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="(item, index) in merchantOrders"
                    :key="index"
                    class="table-data-row"
                    :class="index % 2 === 0 ? 'table-data-row--even' : 'table-data-row--odd'"
                  >
                    <td>
                      <span class="rank-badge" :class="`rank-badge--${item.rank}`">
                        {{ item.rank }}
                      </span>
                    </td>
                    <td>{{ item.name }}</td>
                    <td>
                      <span class="category-tag">{{ item.category }}</span>
                    </td>
                    <td>
                      <span class="ratio-value">{{ item.ratio }}</span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </DatavPanel>
        </div>

        <!-- 右侧区域 -->
        <div class="w-[26%] h-full flex flex-col gap-4">
          <!-- 投诉热门关键词 -->
          <DatavPanel title="投诉热门关键词" :border-box="DatavBorderBox" class="flex-1 min-h-0">
            <template #decoration>
              <DatavDecorations type="1" class="w-[100px]" />
            </template>
            <div class="h-full">
              <ComplaintKeywordsChart />
            </div>
          </DatavPanel>

          <!-- 余额收支 -->
          <DatavPanel title="" :border-box="DatavBorderBox" class="flex-1 min-h-0">
            <template #decoration>
              <DatavDecorations type="1" class="w-[100px]" />
            </template>
            <div class="h-full">
              <BalanceChart />
            </div>
          </DatavPanel>
        </div>
      </main>

      <!-- 时间显示 -->
      <div class="time-display">
        <span class="time-display__icon">🕐</span>
        <span class="time-display__text">{{ currentTime }}</span>
      </div>
    </div>
  </BigScreenContainer>
</template>

<style scoped>
/* 表格样式 */
.table-header-row {
  height: 38px;
  background: linear-gradient(90deg, #1759c7 0%, #1e6fd9 50%, #1759c7 100%);
  color: white;
  font-size: 18px;
  text-align: center;
  box-shadow: 0 2px 8px rgba(23, 89, 199, 0.3);
}

.table-data-row {
  height: 38px;
  color: white;
  font-size: 18px;
  text-align: center;
  transition: color 0.3s ease, background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease, transform 0.3s ease, opacity 0.3s ease;
}

.table-data-row--even {
  background: linear-gradient(90deg, rgba(20, 41, 96, 0.8) 0%, rgba(20, 41, 96, 0.6) 100%);
}

.table-data-row--odd {
  background: linear-gradient(90deg, rgba(22, 60, 135, 0.8) 0%, rgba(22, 60, 135, 0.6) 100%);
}

.table-data-row:hover {
  background: linear-gradient(90deg, rgba(0, 212, 255, 0.2) 0%, rgba(37, 125, 255, 0.15) 100%);
  transform: scale(1.01);
  box-shadow: 0 0 12px rgba(0, 212, 255, 0.3);
}

/* 排名徽章 */
.rank-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  font-weight: bold;
  font-size: 14px;
  transition: color 0.3s ease, background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease, transform 0.3s ease, opacity 0.3s ease;
}

.rank-badge--1 {
  background: linear-gradient(135deg, #ffd700 0%, #ffed4e 100%);
  color: #8b6914;
  box-shadow: 0 0 12px rgba(255, 215, 0, 0.6);
}

.rank-badge--2 {
  background: linear-gradient(135deg, #c0c0c0 0%, #e8e8e8 100%);
  color: #666;
  box-shadow: 0 0 12px rgba(192, 192, 192, 0.6);
}

.rank-badge--3 {
  background: linear-gradient(135deg, #cd7f32 0%, #e8a87c 100%);
  color: #fff;
  box-shadow: 0 0 12px rgba(205, 127, 50, 0.6);
}

.rank-badge--4,
.rank-badge--5,
.rank-badge--6 {
  background: rgba(255, 255, 255, 0.1);
  color: #c3cbde;
}

/* 分类标签 */
.category-tag {
  display: inline-block;
  padding: 4px 12px;
  background: linear-gradient(135deg, rgba(0, 212, 255, 0.15) 0%, rgba(37, 125, 255, 0.1) 100%);
  border: 1px solid rgba(0, 212, 255, 0.3);
  border-radius: 12px;
  font-size: 14px;
  color: #00d4ff;
  transition: color 0.3s ease, background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease, transform 0.3s ease, opacity 0.3s ease;
}

.table-data-row:hover .category-tag {
  background: linear-gradient(135deg, rgba(0, 212, 255, 0.25) 0%, rgba(37, 125, 255, 0.2) 100%);
  border-color: rgba(0, 212, 255, 0.5);
  box-shadow: 0 0 8px rgba(0, 212, 255, 0.4);
}

/* 占比数值 */
.ratio-value {
  font-family: monospace;
  font-weight: bold;
  color: #00d4ff;
  text-shadow: 0 0 8px rgba(0, 212, 255, 0.5);
  transition: color 0.3s ease, background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease, transform 0.3s ease, opacity 0.3s ease;
}

.table-data-row:hover .ratio-value {
  color: #00f2fe;
  text-shadow: 0 0 12px rgba(0, 242, 254, 0.8);
  transform: scale(1.1);
}

/* 时间显示 */
.time-display {
  position: absolute;
  top: 16px;
  right: 16px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  background: linear-gradient(135deg, rgba(0, 212, 255, 0.1) 0%, rgba(37, 125, 255, 0.05) 100%);
  border: 1px solid rgba(0, 212, 255, 0.3);
  border-radius: 20px;
  backdrop-filter: blur(10px);
  animation: timePulse 2s ease-in-out infinite;
}

.time-display__icon {
  font-size: 16px;
  animation: timeIconRotate 4s linear infinite;
}

.time-display__text {
  font-family: monospace;
  font-size: 14px;
  color: #00f2ff;
  text-shadow: 0 0 8px rgba(0, 242, 255, 0.6);
}

@keyframes timePulse {
  0%,
  100% {
    box-shadow: 0 0 12px rgba(0, 212, 255, 0.3);
  }
  50% {
    box-shadow: 0 0 20px rgba(0, 212, 255, 0.5);
  }
}

@keyframes timeIconRotate {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}
</style>
