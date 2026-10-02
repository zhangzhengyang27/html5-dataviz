<template>
  <ScaleContainer>
    <div class="w-full h-full p-3 px-6 pb-6 flex flex-col">
      <LoadingOverlay v-if="loading" />
      <template v-else>
        <!-- 顶部标题 -->
        <header class="flex-shrink-0">
          <div class="flex items-center justify-center gap-3 h-16">
            <Decorations type="10" class="flex-1 max-w-[400px]" />
            <div class="flex items-center justify-center gap-5 w-[620px] flex-shrink-0">
              <Decorations type="8" class="w-[140px]" />
              <div class="flex flex-col items-center justify-center">
                <span
                  class="text-[30px] font-bold tracking-[6px] text-white whitespace-nowrap"
                  style="text-shadow: 0 0 12px rgba(37, 125, 255, 0.6)"
                  >大数据可视化</span
                >
                <Decorations type="6" class="mt-1" />
              </div>
              <Decorations type="8" reverse class="w-[140px]" />
            </div>
            <Decorations type="10" reverse class="flex-1 max-w-[400px]" />
          </div>
          <div class="flex items-center justify-between mt-1.5 px-5">
            <div class="flex items-center gap-3">
              <div
                class="relative flex items-center px-3.5 py-1 bg-[rgba(19,25,47,0.6)] border border-[rgba(37,125,255,0.25)] rounded"
              >
                <span
                  class="absolute left-1 top-1/2 -translate-y-1/2 w-[3px] h-3 bg-[#257dff]"
                  style="box-shadow: 0 0 6px #257dff"
                ></span>
                <span class="text-[13px] text-[#d3d6dd]">数据分析1</span>
              </div>
              <div
                class="relative flex items-center px-3.5 py-1 bg-[rgba(19,25,47,0.6)] border border-[rgba(37,125,255,0.25)] rounded"
              >
                <span class="text-[13px] text-[#d3d6dd]">数据分析2</span>
              </div>
            </div>
            <div class="flex items-center gap-3">
              <div
                class="relative flex items-center px-3.5 py-1 bg-[#1a5cd7] border border-[#1a5cd7] rounded"
              >
                <span class="text-[13px] font-bold text-white">Vue 大数据平台</span>
              </div>
              <div
                class="relative flex items-center px-3.5 py-1 bg-[rgba(19,25,47,0.6)] border border-[rgba(37,125,255,0.25)] rounded"
              >
                <span
                  class="absolute right-1 top-1/2 -translate-y-1/2 w-[3px] h-3 bg-[#257dff]"
                  style="box-shadow: 0 0 6px #257dff"
                ></span>
                <span class="text-[13px] text-[#d3d6dd]"
                  >{{ dateYear }} {{ dateWeek }} {{ dateDay }}</span
                >
              </div>
            </div>
          </div>
        </header>

        <!-- 主体内容 -->
        <main class="flex-1 min-h-0 mt-3 flex flex-col gap-3">
          <!-- 第一行：左侧面板 + 中间区域 -->
          <div class="flex-1 min-h-0 grid grid-cols-[320px_320px_1fr] gap-3">
            <!-- 左侧面板1：任务通过率 -->
            <div class="min-w-0 min-h-0">
              <Panel title="任务通过率" icon="pie-chart" :border-box="BorderBox">
                <template #decoration>
                  <Decorations type="3" />
                </template>
                <div class="h-[200px]">
                  <RoseChart :cdata="roseData" />
                </div>
                <div class="grid grid-cols-2 gap-1.5 mt-2">
                  <div
                    v-for="(item, index) in numberData"
                    :key="index"
                    class="p-1.5 px-2 bg-[rgba(19,25,47,0.5)] rounded"
                  >
                    <div class="flex items-baseline gap-0.5 text-[20px] text-white">
                      <span class="text-[14px] text-[#ffc107]">￥</span>
                      <NumberFlop :config="item.number" />
                    </div>
                    <p
                      class="mt-0.5 text-[11px] text-[#d3d6dd] text-center whitespace-nowrap overflow-hidden text-ellipsis"
                    >
                      {{ item.text }}
                      <span class="text-yellowgreen">(件)</span>
                    </p>
                  </div>
                </div>
              </Panel>
            </div>

            <!-- 左侧面板2：地图数据 -->
            <div class="min-w-0 min-h-0">
              <Panel title="地图数据" icon="pie-chart" :border-box="BorderBox">
                <template #decoration>
                  <Decorations type="1" />
                </template>
                <div class="h-[300px]">
                  <MapChart :cdata="mapData" />
                </div>
              </Panel>
            </div>

            <!-- 中间区域：统计卡片 + 排行榜 + 完成率 -->
            <div class="min-w-0 min-h-0 flex flex-col gap-3">
              <div class="grid grid-cols-3 gap-2.5">
                <div
                  v-for="item in titleItem"
                  :key="item.title"
                  class="relative h-[78px] p-2.5 px-3 rounded-xl border border-white/8 overflow-hidden transition-all duration-350 ease-[cubic-bezier(0.25,0.46,0.45,0.94)] hover:-translate-y-[3px] hover:scale-[1.01] group"
                  :style="{
                    '--card-accent': item.color,
                    background:
                      'linear-gradient(135deg, rgba(20, 30, 58, 0.92) 0%, rgba(12, 19, 40, 0.78) 100%)',
                    boxShadow:
                      '0 4px 14px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.06)',
                  }"
                >
                  <!-- 左侧色条 -->
                  <div
                    class="absolute top-0 left-0 w-[3px] h-full"
                    :style="{
                      background: 'var(--card-accent)',
                      boxShadow: '0 0 14px var(--card-accent)',
                    }"
                  ></div>
                  <!-- 顶部光线 -->
                  <div
                    class="absolute top-0 left-3 right-3 h-[1px] opacity-70 group-hover:opacity-100 transition-opacity"
                    :style="{
                      background:
                        'linear-gradient(90deg, transparent, var(--card-accent), transparent)',
                    }"
                  ></div>
                  <!-- 扫光动画 -->
                  <div
                    class="absolute top-0 -left-full w-1/2 h-full pointer-events-none group-hover:animate-[card-shine_0.85s_ease_forwards]"
                    style="
                      background: linear-gradient(
                        90deg,
                        transparent,
                        rgba(255, 255, 255, 0.12),
                        transparent
                      );
                      transform: skewX(-25deg);
                    "
                  ></div>
                  <!-- 头部 -->
                  <div class="relative z-10 flex items-center gap-2">
                    <span
                      class="inline-flex items-center justify-center w-7 h-7 rounded-lg"
                      :style="{
                        background: 'color-mix(in srgb, var(--card-accent) 12%, transparent)',
                        border: '1px solid color-mix(in srgb, var(--card-accent) 30%, transparent)',
                        boxShadow:
                          '0 0 12px color-mix(in srgb, var(--card-accent) 18%, transparent)',
                      }"
                    >
                      <SvgIcon
                        class="w-4 h-4"
                        :name="item.icon"
                        :style="{
                          color: 'var(--card-accent)',
                          filter: 'drop-shadow(0 0 5px var(--card-accent))',
                        }"
                      />
                    </span>
                    <p
                      class="text-[12px] text-[rgba(211,214,221,0.85)] font-medium tracking-[0.3px] leading-[1.3]"
                    >
                      {{ item.title }}
                    </p>
                  </div>
                  <!-- 数字 -->
                  <div
                    class="relative z-10 mt-1 pl-9 h-7 font-['JetBrains_Mono',ui-monospace,monospace]"
                  >
                    <NumberFlop :config="item.number" />
                  </div>
                </div>
              </div>
              <div class="flex-1 min-h-0 flex gap-2.5">
                <div
                  class="w-[55%] h-full p-2.5 bg-[rgba(19,25,47,0.6)] rounded-lg border border-[rgba(37,125,255,0.15)]"
                >
                  <div class="flex items-center gap-2 text-[#c3cbde] text-[15px] mb-2">
                    <SvgIcon name="chart-pie" />
                    <span>年度负责人组件达标榜</span>
                  </div>
                  <RankingList :config="ranking" />
                </div>
                <div class="w-[45%] h-full flex flex-wrap gap-2">
                  <div
                    class="relative w-[calc(50%-4px)] h-[calc(50%-4px)] pt-6 px-1.5 pb-1.5 rounded-xl border border-white/8 flex flex-col items-center justify-center overflow-hidden transition-all duration-350 ease hover:border-[rgba(0,212,255,0.28)] group"
                    style="
                      background: linear-gradient(
                        145deg,
                        rgba(22, 33, 62, 0.85) 0%,
                        rgba(12, 19, 40, 0.7) 100%
                      );
                      box-shadow:
                        0 4px 14px rgba(0, 0, 0, 0.25),
                        inset 0 1px 0 rgba(255, 255, 255, 0.05);
                    "
                  >
                    <div
                      class="absolute top-0 left-1/2 -translate-x-1/2 w-[70%] h-[2px] opacity-80"
                      style="
                        background: linear-gradient(
                          90deg,
                          transparent,
                          rgba(0, 212, 255, 0.6),
                          transparent
                        );
                      "
                    ></div>
                    <span
                      class="absolute top-1.5 left-2 px-2 py-0.5 text-[11px] text-[rgba(211,214,221,0.9)] font-medium tracking-wide bg-[rgba(0,212,255,0.08)] border border-[rgba(0,212,255,0.15)] rounded-xl z-10"
                      >今日任务通过率</span
                    >
                    <div class="relative w-full h-full min-h-0">
                      <RateRingChart :tips="rate[0].tips" :color-obj="rate[0].colorData" />
                    </div>
                  </div>
                  <div
                    class="relative w-[calc(50%-4px)] h-[calc(50%-4px)] pt-6 px-1.5 pb-1.5 rounded-xl border border-white/8 flex flex-col items-center justify-center overflow-hidden transition-all duration-350 ease hover:border-[rgba(0,212,255,0.28)] group"
                    style="
                      background: linear-gradient(
                        145deg,
                        rgba(22, 33, 62, 0.85) 0%,
                        rgba(12, 19, 40, 0.7) 100%
                      );
                      box-shadow:
                        0 4px 14px rgba(0, 0, 0, 0.25),
                        inset 0 1px 0 rgba(255, 255, 255, 0.05);
                    "
                  >
                    <div
                      class="absolute top-0 left-1/2 -translate-x-1/2 w-[70%] h-[2px] opacity-80"
                      style="
                        background: linear-gradient(
                          90deg,
                          transparent,
                          rgba(0, 212, 255, 0.6),
                          transparent
                        );
                      "
                    ></div>
                    <span
                      class="absolute top-1.5 left-2 px-2 py-0.5 text-[11px] text-[rgba(211,214,221,0.9)] font-medium tracking-wide bg-[rgba(0,212,255,0.08)] border border-[rgba(0,212,255,0.15)] rounded-xl z-10"
                      >今日任务达标率</span
                    >
                    <div class="relative w-full h-full min-h-0">
                      <RateRingChart :tips="rate[1].tips" :color-obj="rate[1].colorData" />
                    </div>
                  </div>
                  <div
                    class="w-full h-[calc(50%-4px)] p-2 bg-[rgba(19,25,47,0.6)] rounded-lg border border-[rgba(37,125,255,0.15)]"
                  >
                    <LiquidChart :config="water" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- 第二行：右侧面板 + 底部图表 -->
          <div class="flex-1 min-h-0 grid grid-cols-[320px_320px_1fr_1fr] gap-3">
            <!-- 右侧面板1：产品销售渠道分析 -->
            <div class="min-w-0 min-h-0">
              <Panel title="产品销售渠道分析" icon="align-horizontal-left" :border-box="BorderBox">
                <div class="flex flex-col gap-2 h-full">
                  <BarChart :config="capsuleConfig" />
                  <div class="flex-1 min-h-0">
                    <RadarChart :cdata="radarData" />
                  </div>
                </div>
              </Panel>
            </div>

            <!-- 右侧面板2：任务完成排行榜 -->
            <div class="min-w-0 min-h-0">
              <Panel title="任务完成排行榜" icon="show-chart" :border-box="BorderBox">
                <div class="h-[calc(100%-36px)] rounded-lg overflow-hidden">
                  <ScrollTable :config="scrollBoardConfig" />
                </div>
              </Panel>
            </div>

            <!-- 底部图表1：数据统计图 -->
            <div class="min-w-0 min-h-0">
              <BorderBox type="13">
                <div class="flex items-center gap-2 text-[#c3cbde] text-[15px] mb-2 relative">
                  <SvgIcon name="chart-bar" />
                  <span>数据统计图</span>
                </div>
                <div class="h-[calc(100%-36px)]">
                  <PenetrationChart :cdata="bottomLeftData" />
                </div>
              </BorderBox>
            </div>

            <!-- 底部图表2：工单修复以及满意度统计图 -->
            <div class="min-w-0 min-h-0">
              <BorderBox type="12">
                <div class="flex items-center gap-2 text-[#c3cbde] text-[15px] mb-2 relative">
                  <SvgIcon name="chart-area" />
                  <span>工单修复以及满意度统计图</span>
                  <Decorations type="2" class="absolute right-0 top-0 h-full" />
                </div>
                <div class="h-[calc(100%-36px)]">
                  <WorkOrderChart :cdata="bottomRightData" />
                </div>
              </BorderBox>
            </div>
          </div>
        </main>
      </template>
    </div>
  </ScaleContainer>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import ScaleContainer from './components/ScaleContainer.vue'
import BorderBox from './components/BorderBox.vue'
import Decorations from './components/Decorations.vue'
import SvgIcon from './components/SvgIcon.vue'
import LoadingOverlay from './components/LoadingOverlay.vue'
import NumberFlop from './components/NumberFlop.vue'
import RankingList from './components/RankingList.vue'
import LiquidChart from './components/LiquidChart.vue'
import Panel from './components/Panel.vue'
import BarChart from './components/BarChart.vue'
import ScrollTable from './components/ScrollTable.vue'
import RateRingChart from './components/charts/RateRingChart.vue'
import PenetrationChart from './components/charts/PenetrationChart.vue'
import WorkOrderChart from './components/charts/WorkOrderChart.vue'
import RoseChart from './components/charts/RoseChart.vue'
import MapChart from './components/charts/MapChart.vue'
import RadarChart from './components/charts/RadarChart.vue'
import { useBdpData } from '@/composables/useBdpData'
import type {
  RoseChartData,
  MapDataItem,
  CapsuleChartData,
  RadarChartData,
  ScrollBoardConfig,
} from '@/types/datavDashboard'

const {
  loading,
  dateDay,
  dateYear,
  dateWeek,
  titleItem,
  ranking,
  water,
  rate,
  bottomLeftData,
  bottomRightData,
  numberData,
} = useBdpData()

// 玫瑰图数据
const roseData = ref<RoseChartData>({
  xData: ['data1', 'data2', 'data3', 'data4', 'data5', 'data6'],
  seriesData: [
    { value: 10, name: 'data1' },
    { value: 5, name: 'data2' },
    { value: 15, name: 'data3' },
    { value: 25, name: 'data4' },
    { value: 20, name: 'data5' },
    { value: 35, name: 'data6' },
  ],
})

// 地图数据
const mapData = ref<MapDataItem[]>([
  { name: '福州市', value: 10 },
  { name: '厦门市', value: 9 },
  { name: '漳州市', value: 8 },
  { name: '泉州市', value: 7 },
  { name: '三明市', value: 6 },
  { name: '莆田市', value: 5 },
  { name: '南平市', value: 4 },
  { name: '龙岩市', value: 3 },
  { name: '宁德市', value: 2 },
])

// 胶囊图配置
const capsuleConfig = ref<CapsuleChartData>({
  data: [
    { name: '南阳', value: 167 },
    { name: '周口', value: 67 },
    { name: '漯河', value: 123 },
    { name: '郑州', value: 55 },
    { name: '西峡', value: 98 },
  ],
})

// 雷达图数据
const radarData = ref<RadarChartData>({
  indicatorData: [
    { name: 'data1', max: 300 },
    { name: 'data2', max: 250 },
    { name: 'data3', max: 300 },
    { name: 'data4', max: 5 },
    { name: 'data5', max: 200 },
    { name: 'data6', max: 100 },
  ],
  dataBJ: [
    [94, 69, 114, 2.08, 73, 39, 22],
    [99, 73, 110, 2.43, 76, 48, 23],
    [31, 12, 30, 0.5, 32, 16, 24],
    [42, 27, 43, 1, 53, 22, 25],
    [154, 117, 157, 3.05, 92, 58, 26],
    [234, 185, 230, 4.09, 123, 69, 27],
    [160, 120, 186, 2.77, 91, 50, 28],
  ],
  dataGZ: [
    [84, 94, 140, 2.238, 68, 18, 22],
    [93, 77, 104, 1.165, 53, 7, 23],
    [99, 130, 227, 3.97, 55, 15, 24],
    [146, 84, 139, 1.094, 40, 17, 25],
    [113, 108, 137, 1.481, 48, 15, 26],
    [81, 48, 62, 1.619, 26, 3, 27],
    [56, 48, 68, 1.336, 37, 9, 28],
  ],
  dataSH: [
    [91, 45, 125, 0.82, 34, 23, 1],
    [65, 27, 78, 0.86, 45, 29, 2],
    [83, 60, 84, 1.09, 73, 27, 3],
    [109, 81, 121, 1.28, 68, 51, 4],
    [106, 77, 114, 1.07, 55, 51, 5],
    [109, 81, 121, 1.28, 68, 51, 6],
    [106, 77, 114, 1.07, 55, 51, 7],
  ],
})

// 滚动板配置
const scrollBoardConfig = ref<ScrollBoardConfig>({
  header: ['组件', '分支', '覆盖率'],
  data: [
    ['组件1', 'dev-1', "<span class='colorGrass'>↑75%</span>"],
    ['组件2', 'dev-2', "<span class='colorRed'>↓33%</span>"],
    ['组件3', 'dev-3', "<span class='colorGrass'>↑100%</span>"],
    ['组件4', 'rea-1', "<span class='colorGrass'>↑94%</span>"],
    ['组件5', 'rea-2', "<span class='colorGrass'>↑95%</span>"],
    ['组件6', 'fix-2', "<span class='colorGrass'>↑63%</span>"],
    ['组件7', 'fix-4', "<span class='colorGrass'>↑84%</span>"],
    ['组件8', 'fix-7', "<span class='colorRed'>↓46%</span>"],
    ['组件9', 'dev-2', "<span class='colorRed'>↓13%</span>"],
    ['组件10', 'dev-9', "<span class='colorGrass'>↑76%</span>"],
  ],
  index: true,
  columnWidth: [50],
})

// 构建数据动态更新
let _updateTimer: ReturnType<typeof setInterval> | null = null
onMounted(() => {
  _updateTimer = setInterval(() => {
    numberData.value.forEach((item, index) => {
      item.number.number[0] += index + 1
    })
  }, 3000)
})
onUnmounted(() => {
  if (_updateTimer) clearInterval(_updateTimer)
})
</script>

<style scoped>
/* 卡片扫光动画 */
@keyframes card-shine {
  to {
    left: 150%;
  }
}

/* DigitalFlop 数字渐变 */
:deep(.bdp-flop) {
  background: linear-gradient(90deg, #fff 0%, #c7e4ff 100%);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  filter: drop-shadow(0 0 8px rgba(255, 255, 255, 0.2));
}

/* 卡片 hover 效果 */
.group:hover {
  border-color: color-mix(in srgb, var(--card-accent) 45%, transparent);
  box-shadow:
    0 10px 28px rgba(0, 0, 0, 0.4),
    0 0 24px color-mix(in srgb, var(--card-accent) 22%, transparent),
    inset 0 1px 0 rgba(255, 255, 255, 0.08);
}
</style>
