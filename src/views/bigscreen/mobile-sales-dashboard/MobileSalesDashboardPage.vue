<script setup lang="ts">
import { onMounted, onBeforeUnmount } from 'vue'
import MobileSalesHeader from './components/MobileSalesHeader.vue'
import SalesBarChart from './components/SalesBarChart.vue'
import SalesLineChart from './components/SalesLineChart.vue'
import SalesPieCharts from './components/SalesPieCharts.vue'
import SalesSunburstChart from './components/SalesSunburstChart.vue'
import SalesRadarChart from './components/SalesRadarChart.vue'

defineOptions({ name: 'MobileSalesDashboardPage' })
const PAGE_CLASS = 'mobile-sales-page-active'

onMounted(() => {
  document.documentElement.classList.add(PAGE_CLASS)
  document.body.classList.add(PAGE_CLASS)
})

onBeforeUnmount(() => {
  document.documentElement.classList.remove(PAGE_CLASS)
  document.body.classList.remove(PAGE_CLASS)
})
</script>

<template>
  <div class="mobile-sales-page dark fixed inset-0 overflow-y-auto overflow-x-hidden bg-[#050914]">
    <!-- 背景网格 -->
    <div class="mobile-sales-page__grid absolute inset-0 pointer-events-none opacity-60" />

    <div class="relative z-10 mx-auto w-full max-w-screen-lg px-3 sm:px-4 pb-6 sm:pb-8">
      <MobileSalesHeader />

      <main class="flex flex-col gap-4 sm:gap-5">
        <div class="h-[320px] sm:h-[420px]">
          <SalesBarChart />
        </div>
        <div class="h-[300px] sm:h-[380px]">
          <SalesLineChart />
        </div>
        <div class="h-[280px] sm:h-[320px]">
          <SalesPieCharts />
        </div>
        <div class="h-[320px] sm:h-[420px]">
          <SalesSunburstChart />
        </div>
        <div class="h-[300px] sm:h-[400px]">
          <SalesRadarChart />
        </div>
      </main>
    </div>
  </div>
</template>

<style scoped>
:global(html.mobile-sales-page-active),
:global(body.mobile-sales-page-active) {
  min-width: auto;
}

.mobile-sales-page__grid {
  background-image:
    linear-gradient(rgba(37, 125, 255, 0.04) 1px, transparent 1px),
    linear-gradient(90deg, rgba(37, 125, 255, 0.04) 1px, transparent 1px);
  background-size: 40px 40px;
}
</style>
