import { ref, onMounted, onUnmounted } from 'vue'
import { useDateTime } from '@/composables/useDateTime'
import type {
  StatCardItem,
  RankingConfig,
  WaterLevelConfig,
  RateItem,
  BottomLeftData,
  BottomRightData,
  BuildStatItem,
} from '@/types/datavDashboard'

/**
 * 大数据平台数据管理 composable
 * 集中管理所有业务数据和定时器逻辑
 */
export function useBdpData() {
  // 加载状态
  const loading = ref(true)

  // 时间显示
  const { date: dateYear, time: dateDay, week: dateWeek } = useDateTime()

  // 模拟加载完成
  let loadingTimer: ReturnType<typeof setTimeout> | null = null

  // 统计卡片数据
  const titleItem = ref<StatCardItem[]>([
    {
      title: '今年累计任务建次数',
      icon: 'show-chart',
      color: '#00d4ff',
      number: {
        number: [120],
        toFixed: 1,
        textAlign: 'left',
        content: '{nt}',
        style: { fontSize: 26, color: '#fff' },
      },
    },
    {
      title: '本月累计任务次数',
      icon: 'calendar',
      color: '#00ff9d',
      number: {
        number: [18],
        toFixed: 1,
        textAlign: 'left',
        content: '{nt}',
        style: { fontSize: 26, color: '#fff' },
      },
    },
    {
      title: '今日累计任务次数',
      icon: 'clock',
      color: '#ffb800',
      number: {
        number: [2],
        toFixed: 1,
        textAlign: 'left',
        content: '{nt}',
        style: { fontSize: 26, color: '#fff' },
      },
    },
    {
      title: '今年失败任务次数',
      icon: 'warning',
      color: '#ff5e5e',
      number: {
        number: [14],
        toFixed: 1,
        textAlign: 'left',
        content: '{nt}',
        style: { fontSize: 26, color: '#fff' },
      },
    },
    {
      title: '今年成功任务次数',
      icon: 'check-circle',
      color: '#00d4ff',
      number: {
        number: [106],
        toFixed: 1,
        textAlign: 'left',
        content: '{nt}',
        style: { fontSize: 26, color: '#fff' },
      },
    },
    {
      title: '今年达标任务个数',
      icon: 'trophy',
      color: '#d0bcff',
      number: {
        number: [100],
        toFixed: 1,
        textAlign: 'left',
        content: '{nt}',
        style: { fontSize: 26, color: '#fff' },
      },
    },
  ])

  // 排行榜数据
  const ranking = ref<RankingConfig>({
    data: [
      { name: '南阳', value: 120 },
      { name: '洛阳', value: 92 },
      { name: '新乡', value: 80 },
      { name: '西峡', value: 78 },
      { name: '商丘', value: 71 },
      { name: '驻马店', value: 66 },
      { name: '安阳', value: 64 },
      { name: '周口', value: 55 },
    ],
    unit: '人',
  })

  // 水位图数据
  const water = ref<WaterLevelConfig>({
    data: [24, 45],
    shape: 'roundRect',
    formatter: '{value}%',
    waveNum: 3,
  })

  // 环形进度图数据
  const rate = ref<RateItem[]>([
    {
      tips: 60,
      colorData: {
        textStyle: '#3fc0fb',
        series: {
          color: ['#00bcd44a', 'transparent'],
          dataColor: { normal: '#03a9f4', shadowColor: '#97e2f5' },
        },
      },
    },
    {
      tips: 40,
      colorData: {
        textStyle: '#67e0e3',
        series: {
          color: ['#faf3a378', 'transparent'],
          dataColor: { normal: '#ff9800', shadowColor: '#fcebad' },
        },
      },
    },
  ])

  // 底部左侧图表数据
  const bottomLeftData = ref<BottomLeftData>({
    category: ['2018', '2019', '2020', '2021', '2022', '2023'],
    lineData: [8000, 9500, 11000, 12500, 14000, 15500],
    barData: [6000, 7500, 9000, 10500, 12000, 13500],
    rateData: [75, 79, 82, 84, 86, 87],
  })

  // 底部右侧图表数据
  const bottomRightData = ref<BottomRightData>({
    year: 2024,
    weekCategory: ['周一', '周二', '周三', '周四', '周五', '周六', '周日'],
    radarData: [
      [80, 90, 10, 2.5],
      [85, 88, 11, 2.8],
      [82, 85, 10, 2.2],
      [78, 92, 9, 2.0],
      [88, 87, 12, 3.0],
      [90, 89, 11, 2.9],
      [84, 91, 10, 2.6],
    ],
    radarDataAvg: [
      [70, 80, 8, 2.0],
      [72, 82, 9, 2.1],
      [74, 81, 8, 1.9],
      [76, 83, 9, 2.2],
      [75, 84, 8, 2.1],
      [73, 82, 9, 2.0],
      [71, 81, 8, 1.9],
    ],
    maxData: 12,
    weekMaxData: [10, 10, 10, 10, 10, 10, 10],
    weekLineData: [120, 132, 101, 134, 90, 230, 210],
  })

  // 构建统计数据（用于 CenterLeft1）
  const numberData = ref<BuildStatItem[]>([
    {
      number: {
        number: [15],
        toFixed: 1,
        textAlign: 'left',
        content: '{nt}',
        style: { fontSize: 24 },
      },
      text: '今日构建总量',
    },
    {
      number: {
        number: [1144],
        toFixed: 1,
        textAlign: 'left',
        content: '{nt}',
        style: { fontSize: 24 },
      },
      text: '总共完成数量',
    },
    {
      number: {
        number: [361],
        toFixed: 1,
        textAlign: 'left',
        content: '{nt}',
        style: { fontSize: 24 },
      },
      text: '正在编译数量',
    },
    {
      number: {
        number: [157],
        toFixed: 1,
        textAlign: 'left',
        content: '{nt}',
        style: { fontSize: 24 },
      },
      text: '未通过数量',
    },
  ])

  // 模拟加载完成
  onMounted(() => {
    loadingTimer = setTimeout(() => {
      loading.value = false
    }, 500)
  })

  // 清理定时器
  onUnmounted(() => {
    if (loadingTimer) clearTimeout(loadingTimer)
  })

  return {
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
  }
}
