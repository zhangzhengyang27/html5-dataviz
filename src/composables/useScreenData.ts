/**
 * 大屏数据管理 Hook (useScreenData)
 * 功能：提供数据可视化大屏所需的模拟数据和实时数据更新功能
 * 特点：
 *    - 管理多个业务模块的模拟数据（设备、性别、骑手、热卖品类、头部指标等）
 *    - 定时更新数据，模拟实时数据变化
 *    - 支持组件挂载和卸载时的自动管理
 *    - 提供响应式数据供组件使用
 *
 * 数据更新说明：
 *    - 默认每 3 秒更新一次数据
 *    - 每次更新会在原数据基础上增加固定增量（默认 10）
 *    - 年龄数据会保留旧值作为动画起始值（startValue）
 */

import { ref } from 'vue'
import { useIntervalUpdate } from '@/composables/useIntervalUpdate'

// ==================== 配置常量 ====================

/** 数据更新间隔（毫秒） */
const UPDATE_INTERVAL = 3000

/** 每次数据更新的增量值 */
const DATA_INCREMENT = 10

// ==================== 类型定义 ====================

interface DeviceItem {
  key: string
  value: number
}

interface DeviceData {
  totalDevices: number
  devices: DeviceItem[]
}

interface AgeItem {
  startValue: number
  value: number
  axis: string
  color: string
}

interface GenderItem {
  key: string
  value: number
}

interface RiderMetricData {
  legend1: string
  legend2: string
  data1: string[]
  data2: string[]
}

interface RiderData {
  axisX: string[]
  orderData: RiderMetricData
  rateData: RiderMetricData
}

interface HotCategoryDataset {
  axisX: string[]
  data1: number[]
  data2: number[]
}

interface HotCategoryData {
  data1: HotCategoryDataset
  data2: HotCategoryDataset
}

interface HeaderMetric {
  title: string
  subTitle: string
  startVal: number
  endVal: number
  img: string
}

interface HeaderProject {
  title: string
  value: string
  img: string
}

interface HeaderData {
  headerData: {
    value: HeaderMetric[]
  }
  project: {
    value: HeaderProject[]
  }
}

type AreaSalesItem = Record<string, string>

interface AreaTopShop {
  shop: string
  order: number
  sales: number
}

interface AreaTopItem {
  city: string
  rate: string
  shop: AreaTopShop[]
}

// ==================== Mock 数据定义 ====================

/** 设备数据 Mock */
const deviceMockData: DeviceData = {
  totalDevices: 1070909,
  devices: [
    {
      key: 'Android',
      value: 423676,
    },
    {
      key: 'IOS',
      value: 373581,
    },
    {
      key: 'PC',
      value: 273652,
    },
  ],
}

/** 年龄数据 Mock */
const ageMockData: AgeItem[] = [
  {
    startValue: 0,
    value: 131107,
    axis: '0-20',
    color: 'rgb(116,166,49)',
  },
  {
    startValue: 0,
    value: 330831,
    axis: '20-30',
    color: 'rgb(190,245,99)',
  },
  {
    startValue: 0,
    value: 551238,
    axis: '30-50',
    color: 'rgb(202,252,137)',
  },
  {
    startValue: 0,
    value: 31088,
    axis: '>50',
    color: 'rgb(251,253,142)',
  },
]

/** 性别数据 Mock */
const genderMockData: GenderItem[] = [
  { key: 'male', value: 1442542 },
  { key: 'female', value: 1442548 },
]

/** 骑手数据 Mock */
const riderMockData: RiderData = {
  axisX: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
  orderData: {
    legend1: '去年骑手月人均接单',
    legend2: '今年骑手月人均接单',
    data1: ['330', '420', '560', '450', '610', '890', '720', '610', '580', '750', '770', '600'],
    data2: ['430', '510', '660', '550', '710', '990', '620', '550', '760', '810', '930', '720'],
  },
  rateData: {
    legend1: '去年月新增骑手',
    legend2: '今年月新增骑手',
    data1: ['129', '223', '202', '197', '300', '112', '333', '249', '178', '322', '401', '167'],
    data2: ['179', '263', '282', '297', '330', '344', '222', '299', '190', '455', '566', '233'],
  },
}

/** 热卖品类数据 Mock */
const hotCategoryMockData: HotCategoryData = {
  data1: {
    axisX: ['粉面粥店', '简餐便当', '汉堡披萨', '香锅冒菜', '小吃炸串', '地方菜系', '轻食简餐'],
    data1: [50, 29, 46, 88, 99, 69, 97],
    data2: [50, 71, 54, 12, 1, 31, 3],
  },
  data2: {
    axisX: ['草莓', '甘蔗', '榴莲', '菠萝', '香蕉', '梨', '苹果'],
    data1: [85, 4, 3, 26, 63, 31, 19],
    data2: [15, 96, 97, 74, 37, 69, 81],
  },
}

/** 头部数据 Mock */
const headerMockData: HeaderData = {
  headerData: {
    value: [
      {
        title: '今日销售额',
        subTitle: "Today's Sales Amount",
        startVal: 40041113,
        endVal: 40105335,
        img: 'https://www.youbaobao.xyz/datav-res/money.png',
      },
      {
        title: '今日订单量',
        subTitle: "Today's Total Orders",
        startVal: 2566778,
        endVal: 2570025,
        img: 'https://www.youbaobao.xyz/datav-res/order.png',
      },
      {
        title: '今日交易用户数',
        subTitle: "Today's Payed Users",
        startVal: 271744,
        endVal: 272200,
        img: 'https://www.youbaobao.xyz/datav-res/member.png',
      },
      {
        title: '今日新增用户数',
        subTitle: "Today's New Users",
        startVal: 1286552,
        endVal: 1289057,
        img: 'https://www.youbaobao.xyz/datav-res/follow.png',
      },
    ],
  },
  project: {
    value: [
      { title: '转化率', value: '13.16%', img: 'https://www.youbaobao.xyz/datav-res/success.png' },
      { title: '退单率', value: '5.73%', img: 'https://www.youbaobao.xyz/datav-res/failed.png' },
    ],
  },
}

/** 区域销售数据 Mock */
const areaSalesMockData: AreaSalesItem[] = [
  {
    order: '北京 -21%',
    shop: '北京 +22%',
    rider: '北京 -9%',
    newShop: '北京 -10%',
    avgOrder: '北京 -9%',
  },
  {
    order: '上海 -7%',
    shop: '上海 -6%',
    rider: '上海 -8%',
    newShop: '上海 -23%',
    avgOrder: '上海 +13%',
  },
  {
    order: '广州 -6%',
    shop: '广州 -12%',
    rider: '广州 -14%',
    newShop: '广州 -22%',
    avgOrder: '广州 -14%',
  },
  {
    order: '深圳 +11%',
    shop: '深圳 -15%',
    rider: '深圳 +14%',
    newShop: '深圳 -22%',
    avgOrder: '深圳 +19%',
  },
  {
    order: '南京 +20%',
    shop: '南京 -6%',
    rider: '南京 -17%',
    newShop: '南京 +6%',
    avgOrder: '南京 -18%',
  },
  {
    order: '杭州 -3%',
    shop: '杭州 -20%',
    rider: '杭州 +5%',
    newShop: '杭州 +20%',
    avgOrder: '杭州 +8%',
  },
  {
    order: '合肥 +17%',
    shop: '合肥 -17%',
    rider: '合肥 -15%',
    newShop: '合肥 +10%',
    avgOrder: '合肥 -23%',
  },
  {
    order: '济南 -20%',
    shop: '济南 -23%',
    rider: '济南 -20%',
    newShop: '济南 +20%',
    avgOrder: '济南 +15%',
  },
  {
    order: '太原 -12%',
    shop: '太原 +15%',
    rider: '太原 -10%',
    newShop: '太原 +13%',
    avgOrder: '太原 -17%',
  },
  {
    order: '成都 +10%',
    shop: '成都 -16%',
    rider: '成都 -7%',
    newShop: '成都 -18%',
    avgOrder: '成都 +19%',
  },
  {
    order: '重庆 +6%',
    shop: '重庆 -8%',
    rider: '重庆 -4%',
    newShop: '重庆 +7%',
    avgOrder: '重庆 +4%',
  },
  {
    order: '苏州 -11%',
    shop: '苏州 +18%',
    rider: '苏州 +22%',
    newShop: '苏州 +17%',
    avgOrder: '苏州 -6%',
  },
  {
    order: '无锡 -16%',
    shop: '无锡 -7%',
    rider: '无锡 -7%',
    newShop: '无锡 +14%',
    avgOrder: '无锡 -8%',
  },
  {
    order: '常州 +16%',
    shop: '常州 -8%',
    rider: '常州 -14%',
    newShop: '常州 +10%',
    avgOrder: '常州 +11%',
  },
  {
    order: '温州 -12%',
    shop: '温州 +7%',
    rider: '温州 -11%',
    newShop: '温州 -10%',
    avgOrder: '温州 +16%',
  },
  {
    order: '哈尔滨 +9%',
    shop: '哈尔滨 +17%',
    rider: '哈尔滨 -18%',
    newShop: '哈尔滨 +15%',
    avgOrder: '哈尔滨 -8%',
  },
  {
    order: '长春 -4%',
    shop: '长春 -16%',
    rider: '长春 -6%',
    newShop: '长春 +6%',
    avgOrder: '长春 +9%',
  },
  {
    order: '大连 -14%',
    shop: '大连 -13%',
    rider: '大连 -18%',
    newShop: '大连 -22%',
    avgOrder: '大连 -22%',
  },
  {
    order: '沈阳 +16%',
    shop: '沈阳 -8%',
    rider: '沈阳 +22%',
    newShop: '沈阳 +5%',
    avgOrder: '沈阳 +16%',
  },
  {
    order: '拉萨 +23%',
    shop: '拉萨 -8%',
    rider: '拉萨 +16%',
    newShop: '拉萨 +1%',
    avgOrder: '拉萨 -22%',
  },
  {
    order: '呼和浩特 -6%',
    shop: '呼和浩特 +5%',
    rider: '呼和浩特 +17%',
    newShop: '呼和浩特 -19%',
    avgOrder: '呼和浩特 +15%',
  },
  {
    order: '武汉 -13%',
    shop: '武汉 -3%',
    rider: '武汉 -9%',
    newShop: '武汉 +2%',
    avgOrder: '武汉 +8%',
  },
  {
    order: '南宁 +7%',
    shop: '南宁 -6%',
    rider: '南宁 +4%',
    newShop: '南宁 +24%',
    avgOrder: '南宁 -7%',
  },
]

/** 地区商家销售排行数据 Mock */
const areaTopMockData: AreaTopItem[] = [
  {
    city: '北京',
    rate: '+16%',
    shop: [
      { shop: '必胜客', order: 837, sales: 16673 },
      { shop: '肯德基', order: 160, sales: 2169 },
      { shop: '麦当劳', order: 123, sales: 2328 },
      { shop: '海底捞', order: 885, sales: 11398 },
    ],
  },
  {
    city: '上海',
    rate: '+16%',
    shop: [
      { shop: '必胜客', order: 985, sales: 15612 },
      { shop: '肯德基', order: 756, sales: 9465 },
      { shop: '麦当劳', order: 770, sales: 15361 },
      { shop: '海底捞', order: 392, sales: 6671 },
    ],
  },
  {
    city: '广州',
    rate: '+24%',
    shop: [
      { shop: '必胜客', order: 197, sales: 3906 },
      { shop: '肯德基', order: 740, sales: 13497 },
      { shop: '麦当劳', order: 49, sales: 763 },
      { shop: '海底捞', order: 618, sales: 12044 },
    ],
  },
  {
    city: '深圳',
    rate: '+15%',
    shop: [
      { shop: '必胜客', order: 495, sales: 6281 },
      { shop: '肯德基', order: 526, sales: 8700 },
      { shop: '麦当劳', order: 872, sales: 14100 },
      { shop: '海底捞', order: 24, sales: 378 },
    ],
  },
  {
    city: '南京',
    rate: '-22%',
    shop: [
      { shop: '必胜客', order: 858, sales: 15778 },
      { shop: '肯德基', order: 115, sales: 1959 },
      { shop: '麦当劳', order: 553, sales: 10142 },
      { shop: '海底捞', order: 256, sales: 3653 },
    ],
  },
  {
    city: '杭州',
    rate: '-8%',
    shop: [
      { shop: '必胜客', order: 151, sales: 2721 },
      { shop: '肯德基', order: 674, sales: 9051 },
      { shop: '麦当劳', order: 435, sales: 8178 },
      { shop: '海底捞', order: 799, sales: 11753 },
    ],
  },
  {
    city: '合肥',
    rate: '+6%',
    shop: [
      { shop: '必胜客', order: 409, sales: 4106 },
      { shop: '肯德基', order: 727, sales: 9131 },
      { shop: '麦当劳', order: 964, sales: 19116 },
      { shop: '海底捞', order: 316, sales: 4300 },
    ],
  },
  {
    city: '济南',
    rate: '+7%',
    shop: [
      { shop: '必胜客', order: 650, sales: 11258 },
      { shop: '肯德基', order: 207, sales: 2146 },
      { shop: '麦当劳', order: 328, sales: 5769 },
      { shop: '海底捞', order: 455, sales: 8367 },
    ],
  },
  {
    city: '太原',
    rate: '+7%',
    shop: [
      { shop: '必胜客', order: 956, sales: 16844 },
      { shop: '肯德基', order: 372, sales: 5364 },
      { shop: '麦当劳', order: 813, sales: 14658 },
      { shop: '海底捞', order: 583, sales: 8599 },
    ],
  },
  {
    city: '成都',
    rate: '+5%',
    shop: [
      { shop: '必胜客', order: 986, sales: 13784 },
      { shop: '肯德基', order: 761, sales: 12876 },
      { shop: '麦当劳', order: 365, sales: 6438 },
      { shop: '海底捞', order: 981, sales: 12723 },
    ],
  },
  {
    city: '重庆',
    rate: '-7%',
    shop: [
      { shop: '必胜客', order: 28, sales: 532 },
      { shop: '肯德基', order: 351, sales: 3797 },
      { shop: '麦当劳', order: 565, sales: 7350 },
      { shop: '海底捞', order: 859, sales: 15109 },
    ],
  },
  {
    city: '苏州',
    rate: '+11%',
    shop: [
      { shop: '必胜客', order: 972, sales: 12733 },
      { shop: '肯德基', order: 406, sales: 6475 },
      { shop: '麦当劳', order: 992, sales: 17796 },
      { shop: '海底捞', order: 261, sales: 2993 },
    ],
  },
  {
    city: '无锡',
    rate: '-16%',
    shop: [
      { shop: '必胜客', order: 598, sales: 11810 },
      { shop: '肯德基', order: 539, sales: 7998 },
      { shop: '麦当劳', order: 968, sales: 16417 },
      { shop: '海底捞', order: 385, sales: 3973 },
    ],
  },
  {
    city: '常州',
    rate: '-20%',
    shop: [
      { shop: '必胜客', order: 293, sales: 2947 },
      { shop: '肯德基', order: 725, sales: 8830 },
      { shop: '麦当劳', order: 531, sales: 9414 },
      { shop: '海底捞', order: 800, sales: 12488 },
    ],
  },
  {
    city: '温州',
    rate: '-20%',
    shop: [
      { shop: '必胜客', order: 46, sales: 827 },
      { shop: '肯德基', order: 723, sales: 11922 },
      { shop: '麦当劳', order: 560, sales: 9654 },
      { shop: '海底捞', order: 122, sales: 1858 },
    ],
  },
  {
    city: '哈尔滨',
    rate: '-5%',
    shop: [
      { shop: '必胜客', order: 571, sales: 6229 },
      { shop: '肯德基', order: 426, sales: 7331 },
      { shop: '麦当劳', order: 254, sales: 4732 },
      { shop: '海底捞', order: 510, sales: 8241 },
    ],
  },
  {
    city: '长春',
    rate: '-9%',
    shop: [
      { shop: '必胜客', order: 536, sales: 6078 },
      { shop: '肯德基', order: 47, sales: 568 },
      { shop: '麦当劳', order: 883, sales: 15143 },
      { shop: '海底捞', order: 42, sales: 749 },
    ],
  },
  {
    city: '大连',
    rate: '-5%',
    shop: [
      { shop: '必胜客', order: 172, sales: 2098 },
      { shop: '肯德基', order: 391, sales: 7034 },
      { shop: '麦当劳', order: 840, sales: 12306 },
      { shop: '海底捞', order: 954, sales: 14138 },
    ],
  },
  {
    city: '沈阳',
    rate: '-10%',
    shop: [
      { shop: '必胜客', order: 980, sales: 19502 },
      { shop: '肯德基', order: 153, sales: 2666 },
      { shop: '麦当劳', order: 217, sales: 4320 },
      { shop: '海底捞', order: 799, sales: 8325 },
    ],
  },
  {
    city: '拉萨',
    rate: '-5%',
    shop: [
      { shop: '必胜客', order: 258, sales: 4963 },
      { shop: '肯德基', order: 870, sales: 9961 },
      { shop: '麦当劳', order: 911, sales: 10567 },
      { shop: '海底捞', order: 818, sales: 16270 },
    ],
  },
  {
    city: '呼和浩特',
    rate: '+17%',
    shop: [
      { shop: '必胜客', order: 810, sales: 8910 },
      { shop: '肯德基', order: 892, sales: 10498 },
      { shop: '麦当劳', order: 454, sales: 8144 },
      { shop: '海底捞', order: 431, sales: 7719 },
    ],
  },
  {
    city: '武汉',
    rate: '-7%',
    shop: [
      { shop: '必胜客', order: 473, sales: 6891 },
      { shop: '肯德基', order: 198, sales: 2890 },
      { shop: '麦当劳', order: 528, sales: 8495 },
      { shop: '海底捞', order: 980, sales: 19492 },
    ],
  },
  {
    city: '南宁',
    rate: '+9%',
    shop: [
      { shop: '必胜客', order: 204, sales: 3194 },
      { shop: '肯德基', order: 515, sales: 5304 },
      { shop: '麦当劳', order: 274, sales: 3109 },
      { shop: '海底捞', order: 503, sales: 5598 },
    ],
  },
]

// ==================== 工具函数 ====================

/**
 * 更新数值数组
 * @param array - 要更新的数组
 * @param increment - 增量值
 * @returns 更新后的字符串数组
 */
const updateNumberArray = (array: string[], increment = DATA_INCREMENT): string[] => {
  return array.map((item) => {
    const numValue = Number(item)
    return String(numValue + increment)
  })
}

/**
 * 更新设备数据
 * @param deviceData - 设备数据对象
 * @returns 更新后的设备数据
 */
const updateDeviceData = (deviceData: DeviceData): DeviceData => {
  return {
    ...deviceData,
    totalDevices: deviceData.totalDevices + DATA_INCREMENT,
    devices: deviceData.devices.map((device) => ({
      ...device,
      value: device.value + DATA_INCREMENT,
    })),
  }
}

/**
 * 更新年龄数据
 * @param ageData - 年龄数据数组
 * @returns 更新后的年龄数据
 */
const updateAgeData = (ageData: AgeItem[]): AgeItem[] => {
  return ageData.map((item) => ({
    ...item,
    startValue: item.value, // 保留旧值作为动画起始值
    value: item.value + DATA_INCREMENT,
  }))
}

/**
 * 更新性别数据
 * @param genderData - 性别数据数组
 * @returns 更新后的性别数据
 */
const updateGenderData = (genderData: GenderItem[]): GenderItem[] => {
  return genderData.map((item) => ({
    ...item,
    value: item.value + DATA_INCREMENT,
  }))
}

/**
 * 更新骑手数据
 * @param riderData - 骑手数据对象
 * @returns 更新后的骑手数据
 */
const updateRiderData = (riderData: RiderData): RiderData => {
  return {
    ...riderData,
    orderData: {
      ...riderData.orderData,
      data1: updateNumberArray(riderData.orderData.data1),
      data2: updateNumberArray(riderData.orderData.data2),
    },
    rateData: {
      ...riderData.rateData,
      data1: updateNumberArray(riderData.rateData.data1),
      data2: updateNumberArray(riderData.rateData.data2),
    },
  }
}

/**
 * 更新热卖品类数据
 * @param hotCategoryData - 热卖品类数据对象
 * @returns 更新后的热卖品类数据
 */
const updateHotCategoryData = (hotCategoryData: HotCategoryData): HotCategoryData => {
  return {
    ...hotCategoryData,
    data1: {
      ...hotCategoryData.data1,
      data1: hotCategoryData.data1.data1.map((item) => item + DATA_INCREMENT),
    },
    data2: {
      ...hotCategoryData.data2,
      data1: hotCategoryData.data2.data1.map((item) => item + DATA_INCREMENT),
    },
  }
}

// ==================== Hook 主函数 ====================

interface UseScreenDataReturn {
  todayUser: ReturnType<typeof ref<number>>
  growthLastDay: ReturnType<typeof ref<number>>
  growthLastMonth: ReturnType<typeof ref<number>>
  averageAge: ReturnType<typeof ref<number>>
  ageData: ReturnType<typeof ref<AgeItem[]>>
  deviceData: ReturnType<typeof ref<DeviceData>>
  genderData: ReturnType<typeof ref<GenderItem[]>>
  riderData: ReturnType<typeof ref<RiderData>>
  hotCategoryData: ReturnType<typeof ref<HotCategoryData>>
  headerData: ReturnType<typeof ref<HeaderData>>
  areaSales: ReturnType<typeof ref<AreaSalesItem[]>>
  areaTop: ReturnType<typeof ref<AreaTopItem[]>>
}

/**
 * 大屏数据管理 Hook
 * @returns 包含所有响应式数据的对象
 */
export default function useScreenData(): UseScreenDataReturn {
  // 响应式数据定义
  const deviceData = ref<DeviceData>(deviceMockData)
  const genderData = ref<GenderItem[]>(genderMockData)
  const riderData = ref<RiderData>(riderMockData)
  const hotCategoryData = ref<HotCategoryData>(hotCategoryMockData)
  const headerData = ref<HeaderData>(headerMockData)
  const todayUser = ref<number>(1000)
  const growthLastDay = ref<number>(10.15)
  const growthLastMonth = ref<number>(15.25)
  const ageData = ref<AgeItem[]>(ageMockData)
  const averageAge = ref<number>(0)
  const areaSales = ref<AreaSalesItem[]>(areaSalesMockData)
  const areaTop = ref<AreaTopItem[]>(areaTopMockData)

  /**
   * 将数值限制在 [min, max] 范围内循环
   * @param value - 当前值
   * @param increment - 增量
   * @param min - 最小值
   * @param max - 最大值
   * @returns 循环后的值
   */
  const wrapNumber = (value: number, increment: number, min: number, max: number): number => {
    const next = value + increment
    if (next > max) return min
    return next
  }

  /**
   * 更新所有数据
   * 在每个更新周期中，更新所有业务数据
   */
  const updateAllData = () => {
    // 更新简单数值，限制在合理范围内循环
    todayUser.value += DATA_INCREMENT
    growthLastDay.value = wrapNumber(growthLastDay.value, 1, 0, 100)
    growthLastMonth.value = wrapNumber(growthLastMonth.value, 1, 0, 100)
    averageAge.value = wrapNumber(averageAge.value, 1, 18, 80)

    // 更新复杂数据结构
    deviceData.value = updateDeviceData(deviceData.value)
    ageData.value = updateAgeData(ageData.value)
    genderData.value = updateGenderData(genderData.value)
    riderData.value = updateRiderData(riderData.value)
    hotCategoryData.value = updateHotCategoryData(hotCategoryData.value)
  }

  /**
   * 使用轮询 Composable 启动定时更新
   */
  useIntervalUpdate(updateAllData, UPDATE_INTERVAL)

  return {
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
  }
}
