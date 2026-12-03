<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import BigScreenContainer from '../components/BigScreenContainer.vue'
import BigScreenHeader from '../components/BigScreenHeader.vue'
import DatavPanel from '@/components/datav/DatavPanel.vue'
import DatavBorderBox from '@/components/datav/DatavBorderBox.vue'
import DatavDecorations from '@/components/datav/DatavDecorations.vue'
import DatavCountTo from '@/components/datav/DatavCountTo.vue'
import TrafficChart from './components/TrafficChart.vue'
import CaseBarChart from './components/CaseBarChart.vue'
import CasePieChart from './components/CasePieChart.vue'
import CaseRadarChart from './components/CaseRadarChart.vue'
import ScrollList from './components/ScrollList.vue'

defineOptions({ name: 'PoliceMonitorPage' })
// 顶部统计指标
const stats = ref([
  { label: '停止', subLabel: '违章', value: 142, color: '#00fcff' },
  { label: '今日', subLabel: '报警', value: 6035, color: '#ffd237' },
  { label: '警员', subLabel: '在线', value: 5236, color: '#00fcff' },
  { label: '警车', subLabel: '在线', value: 6035, color: '#ffd237' },
])

// 实时报警数据
const alarmItems = ref([
  { level: '严重', levelColor: 'red', name: '中山路', case: '拥堵', time: '1/13:00' },
  { level: '严重', levelColor: 'red', name: '人民大道', case: '事故', time: '1/13:05' },
  { level: '严重', levelColor: 'red', name: '南京路', case: '拥堵', time: '1/13:10' },
  { level: '严重', levelColor: 'red', name: '淮海路', case: '违停', time: '1/13:15' },
  { level: '严重', levelColor: 'red', name: '延安路', case: '拥堵', time: '1/13:20' },
  { level: '严重', levelColor: 'red', name: '虹桥路', case: '事故', time: '1/13:25' },
  { level: '一般', levelColor: 'green', name: '徐家汇路', case: '拥堵', time: '1/13:30' },
  { level: '严重', levelColor: 'red', name: '天钥桥路', case: '违停', time: '1/13:35' },
  { level: '严重', levelColor: 'red', name: '漕溪北路', case: '拥堵', time: '1/13:40' },
  { level: '严重', levelColor: 'red', name: '华山路', case: '事故', time: '1/13:45' },
  { level: '一般', levelColor: 'deepskyblue', name: '愚园路', case: '拥堵', time: '1/13:50' },
  { level: '严重', levelColor: 'red', name: '长宁路', case: '违停', time: '1/13:55' },
  { level: '严重', levelColor: 'red', name: '江苏路', case: '拥堵', time: '1/14:00' },
])

// 移动端上报数据
const mobileItems = ref([
  { level: '严重', levelColor: 'red', name: '中山路', case: '拥堵', time: '1/13:00' },
  { level: '严重', levelColor: 'red', name: '人民大道', case: '事故', time: '1/13:05' },
  { level: '一般', levelColor: 'deepskyblue', name: '南京路', case: '拥堵', time: '1/13:10' },
  { level: '严重', levelColor: 'red', name: '淮海路', case: '违停', time: '1/13:15' },
  { level: '严重', levelColor: 'red', name: '延安路', case: '拥堵', time: '1/13:20' },
  { level: '严重', levelColor: 'red', name: '虹桥路', case: '事故', time: '1/13:25' },
  { level: '严重', levelColor: 'red', name: '徐家汇路', case: '拥堵', time: '1/13:30' },
  { level: '严重', levelColor: 'red', name: '天钥桥路', case: '违停', time: '1/13:35' },
  { level: '一般', levelColor: 'green', name: '漕溪北路', case: '拥堵', time: '1/13:40' },
  { level: '严重', levelColor: 'red', name: '华山路', case: '事故', time: '1/13:45' },
  { level: '严重', levelColor: 'red', name: '愚园路', case: '拥堵', time: '1/13:50' },
  { level: '严重', levelColor: 'red', name: '长宁路', case: '违停', time: '1/13:55' },
  { level: '严重', levelColor: 'red', name: '江苏路', case: '拥堵', time: '1/14:00' },
])

// 底部导航图标（使用 emoji 替代图片）
const bottomIcons = [
  { icon: '️', label: '默认' },
  { icon: '⛶', label: '最大化' },
  { icon: '—', label: '最小化' },
  { icon: '🚗', label: '车辆布控' },
  { icon: '👤', label: '人员布控' },
  { icon: '🚫', label: '禁远' },
  { icon: '', label: '监控' },
  { icon: '⚠️', label: '违章' },
  { icon: '🔔', label: '报警' },
]

// 警员分布数据
const officerDistribution = ref([
  { area: '浦东新区', value: 856, percentage: 28 },
  { area: '黄浦区', value: 423, percentage: 14 },
  { area: '徐汇区', value: 389, percentage: 13 },
  { area: '长宁区', value: 312, percentage: 10 },
  { area: '静安区', value: 298, percentage: 10 },
  { area: '普陀区', value: 267, percentage: 9 },
  { area: '虹口区', value: 234, percentage: 8 },
  { area: '其他', value: 257, percentage: 8 },
])

// 案件处理效率
const caseEfficiency = ref([
  { stage: '接警', avgTime: '2.3', unit: '分钟', color: '#00d4ff' },
  { stage: '出警', avgTime: '8.5', unit: '分钟', color: '#257dff' },
  { stage: '到场', avgTime: '15.2', unit: '分钟', color: '#7b2fff' },
  { stage: '处理', avgTime: '45.8', unit: '分钟', color: '#f093fb' },
])

// 当前时间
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
    <div class="police-screen w-full h-full flex flex-col relative overflow-hidden">
      <!-- 顶部标题 -->
      <BigScreenHeader title="上海市警务通监控系统" />

      <!-- 主体内容区域 -->
      <main class="flex-1 min-h-0 px-4 pb-4 flex gap-4">
        <!-- 左侧区域 -->
        <div class="w-[22%] flex flex-col gap-4">
          <!-- 报警信息实时显示 -->
          <DatavPanel title="报警信息实时显示" :border-box="DatavBorderBox" class="flex-1 min-h-0">
            <div class="h-full flex flex-col">
              <div class="flex-1 flex flex-col justify-around py-2">
                <div
                  v-for="(group, gIndex) in [
                    [stats[0], stats[1]],
                    [stats[2], stats[3]],
                  ]"
                  :key="gIndex"
                  class="flex justify-around"
                >
                  <div
                    v-for="item in group"
                    :key="item.label + item.subLabel"
                    class="flex items-center gap-2"
                  >
                    <div class="text-[14px] text-[#00aeff] leading-tight">
                      <div>{{ item.label }}</div>
                      <div class="text-center">{{ item.subLabel }}</div>
                    </div>
                    <div class="text-[28px] font-bold" :style="{ color: item.color }">
                      <DatavCountTo :end-val="item.value" :duration="2000" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </DatavPanel>

          <!-- 案件管理分析 -->
          <DatavPanel title="案件管理分析" :border-box="DatavBorderBox" class="flex-1 min-h-0">
            <div class="h-full flex flex-col gap-2">
              <div class="flex items-center gap-2 text-[#0089f3] text-[14px]">
                <DatavDecorations type="1" class="w-[20px]" />
                <span>案件受理量</span>
              </div>
              <div class="flex-1 min-h-0">
                <CaseBarChart />
              </div>
              <div class="flex items-center gap-2 text-[#0089f3] text-[14px]">
                <DatavDecorations type="1" class="w-[20px]" />
                <span>案件类型分布</span>
              </div>
              <div class="flex-1 min-h-0">
                <CasePieChart />
              </div>
            </div>
          </DatavPanel>

          <!-- 实时报警信息 -->
          <DatavPanel title="实时报警信息" :border-box="DatavBorderBox" class="flex-1 min-h-0">
            <div class="h-full flex flex-col">
              <div class="flex text-center text-[#00b4ff] text-[12px] font-bold py-1">
                <span class="w-1/4">等级</span>
                <span class="w-1/4">名称</span>
                <span class="w-1/4">案情</span>
                <span class="w-1/4">时间</span>
              </div>
              <div class="flex-1 min-h-0 overflow-hidden">
                <ScrollList :items="alarmItems" direction="down" :speed="0.5" />
              </div>
            </div>
          </DatavPanel>
        </div>

        <!-- 中间区域 -->
        <div class="flex-1 flex flex-col gap-4">
          <!-- 早晚高峰流量信息监控 -->
          <DatavPanel
            title="早晚高峰流量信息监控"
            :border-box="DatavBorderBox"
            class="flex-1 min-h-0"
          >
            <div class="h-full">
              <TrafficChart />
            </div>
          </DatavPanel>

          <!-- 案件综合分析 -->
          <DatavPanel title="案件综合分析" :border-box="DatavBorderBox" class="flex-1 min-h-0">
            <div class="h-full">
              <CaseRadarChart />
            </div>
          </DatavPanel>

          <!-- 移动端信息上报 -->
          <DatavPanel title="移动端信息上报" :border-box="DatavBorderBox" class="flex-1 min-h-0">
            <div class="h-full flex flex-col">
              <div class="flex text-center text-[#00b4ff] text-[12px] font-bold py-1">
                <span class="w-1/4">等级</span>
                <span class="w-1/4">名称</span>
                <span class="w-1/4">案情</span>
                <span class="w-1/4">时间</span>
              </div>
              <div class="flex-1 min-h-0 overflow-hidden">
                <ScrollList :items="mobileItems" direction="down" :speed="0.5" />
              </div>
            </div>
          </DatavPanel>
        </div>

        <!-- 右侧区域 -->
        <div class="w-[22%] flex flex-col gap-4">
          <!-- 警员分布统计 -->
          <DatavPanel title="警员分布统计" :border-box="DatavBorderBox" class="flex-1 min-h-0">
            <div class="h-full flex flex-col gap-2 overflow-y-auto">
              <div
                v-for="(item, index) in officerDistribution"
                :key="index"
                class="distribution-item"
              >
                <div class="flex items-center justify-between mb-1">
                  <span class="text-[12px] text-[#c3cbde]">{{ item.area }}</span>
                  <span class="text-[13px] font-bold text-white font-mono">{{ item.value }}人</span>
                </div>
                <div class="h-[6px] bg-white/10 rounded-full overflow-hidden">
                  <div
                    class="h-full rounded-full transition-all duration-1000 distribution-bar"
                    :style="{
                      width: item.percentage + '%',
                      background: `linear-gradient(90deg, #257dff, #00d4ff)`,
                    }"
                  />
                </div>
                <div class="text-[10px] text-[#00d4ff] mt-0.5">{{ item.percentage }}%</div>
              </div>
            </div>
          </DatavPanel>

          <!-- 案件处理效率 -->
          <DatavPanel title="案件处理效率" :border-box="DatavBorderBox" class="flex-1 min-h-0">
            <div class="h-full flex flex-col gap-3">
              <div v-for="(item, index) in caseEfficiency" :key="index" class="efficiency-item">
                <div class="flex items-center justify-between mb-2">
                  <span class="text-[13px] text-white font-medium">{{ item.stage }}</span>
                  <div class="flex items-baseline gap-1">
                    <span class="text-[20px] font-bold font-mono" :style="{ color: item.color }">{{
                      item.avgTime
                    }}</span>
                    <span class="text-[11px] text-[#c3cbde]">{{ item.unit }}</span>
                  </div>
                </div>
                <div class="h-[4px] bg-white/10 rounded-full overflow-hidden">
                  <div
                    class="h-full rounded-full efficiency-bar"
                    :style="{
                      width: (index + 1) * 25 + '%',
                      background: item.color,
                      boxShadow: `0 0 8px ${item.color}`,
                    }"
                  />
                </div>
              </div>
            </div>
          </DatavPanel>
        </div>
      </main>

      <!-- 底部导航栏 -->
      <footer
        class="h-[6%] shrink-0 flex items-center justify-between px-4 relative"
        style="
          background: linear-gradient(
            90deg,
            rgba(0, 40, 80, 0.9) 0%,
            rgba(0, 80, 160, 0.6) 50%,
            rgba(0, 40, 80, 0.9) 100%
          );
        "
      >
        <div class="flex items-center gap-2">
          <button class="nav-btn">视频监控</button>
          <button class="nav-btn">信息查询</button>
        </div>

        <div class="flex items-center gap-1">
          <div
            v-for="icon in bottomIcons"
            :key="icon.label"
            class="w-[50px] h-[50px] flex flex-col items-center justify-center cursor-pointer hover:opacity-80 transition-opacity"
          >
            <span class="text-[20px]">{{ icon.icon }}</span>
            <span class="text-[10px] text-white/70 mt-0.5">{{ icon.label }}</span>
          </div>
        </div>

        <div class="flex items-center gap-2">
          <button class="nav-btn">综合分析</button>
          <button class="nav-btn">问题反馈</button>
        </div>
      </footer>

      <!-- 时间显示 -->
      <div class="absolute top-4 right-4 text-[#00f2ff] text-[14px] font-mono">
        {{ currentTime }}
      </div>
    </div>
  </BigScreenContainer>
</template>

<style scoped>
.police-screen {
  background: linear-gradient(180deg, #0a1628 0%, #0d2137 30%, #0a1e3d 60%, #071428 100%);
}

.police-screen::before {
  content: '';
  position: absolute;
  inset: 0;
  background:
    radial-gradient(ellipse at 50% 0%, rgba(0, 100, 200, 0.15) 0%, transparent 60%),
    radial-gradient(ellipse at 0% 50%, rgba(0, 80, 180, 0.08) 0%, transparent 50%),
    radial-gradient(ellipse at 100% 50%, rgba(0, 80, 180, 0.08) 0%, transparent 50%);
  pointer-events: none;
}

/* 警员分布 */
.distribution-item {
  padding: 8px 10px;
  background: linear-gradient(135deg, rgba(37, 125, 255, 0.05) 0%, rgba(0, 212, 255, 0.02) 100%);
  border-radius: 6px;
  transition: color 0.3s ease, background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease, transform 0.3s ease, opacity 0.3s ease;
}

.distribution-item:hover {
  background: linear-gradient(135deg, rgba(37, 125, 255, 0.1) 0%, rgba(0, 212, 255, 0.05) 100%);
  transform: translateX(2px);
}

.distribution-bar {
  box-shadow: 0 0 6px rgba(0, 212, 255, 0.4);
}

/* 案件处理效率 */
.efficiency-item {
  padding: 10px 12px;
  background: linear-gradient(135deg, rgba(15, 23, 50, 0.6) 0%, rgba(10, 18, 40, 0.8) 100%);
  border-radius: 8px;
  border: 1px solid rgba(37, 125, 255, 0.1);
  transition: color 0.3s ease, background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease, transform 0.3s ease, opacity 0.3s ease;
}

.efficiency-item:hover {
  border-color: rgba(0, 212, 255, 0.3);
  box-shadow: 0 0 12px rgba(0, 212, 255, 0.1);
}

.efficiency-bar {
  transition: width 0.3s ease, background-color 0.3s ease;
}

/* 导航按钮 */
.nav-btn {
  width: 110px;
  height: 28px;
  color: white;
  font-size: 12px;
  text-align: center;
  line-height: 28px;
  background: linear-gradient(135deg, rgba(37, 125, 255, 0.3) 0%, rgba(0, 212, 255, 0.2) 100%);
  border: 1px solid rgba(0, 180, 255, 0.4);
  border-radius: 4px;
  cursor: pointer;
  transition: color 0.3s ease, background-color 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease, transform 0.3s ease, opacity 0.3s ease;
  font-weight: 500;
}

.nav-btn:hover {
  background: linear-gradient(135deg, rgba(37, 125, 255, 0.5) 0%, rgba(0, 212, 255, 0.3) 100%);
  border-color: rgba(0, 200, 255, 0.6);
  box-shadow: 0 0 12px rgba(0, 212, 255, 0.3);
  transform: translateY(-1px);
}
</style>
