/**
 * 本地静态数据层（替代原 mockjs 网络拦截）。
 * 直接返回随机生成的静态数据，不依赖任何后端接口。
 */

export interface ApiResponse<T = any> {
  success: boolean
  data: T
  msg?: string
}

const rndInt = (min: number, max: number): number =>
  Math.floor(Math.random() * (max - min + 1)) + min

const pick = (arr: string[]): string => arr[Math.floor(Math.random() * arr.length)]

const PROVINCES = [
  '北京市',
  '天津市',
  '河北省',
  '山西省',
  '内蒙古自治区',
  '辽宁省',
  '吉林省',
  '黑龙江省',
  '上海市',
  '江苏省',
  '浙江省',
  '安徽省',
  '福建省',
  '江西省',
  '山东省',
  '河南省',
  '湖北省',
  '湖南省',
  '广东省',
  '广西壮族自治区',
  '海南省',
  '重庆市',
  '四川省',
  '贵州省',
  '云南省',
  '西藏自治区',
  '陕西省',
  '甘肃省',
  '青海省',
  '宁夏回族自治区',
  '新疆维吾尔自治区',
  '台湾省',
  '香港特别行政区',
  '澳门特别行政区',
]

const CITIES = [
  '北京市',
  '上海市',
  '广州市',
  '深圳市',
  '杭州市',
  '南京市',
  '成都市',
  '武汉市',
  '西安市',
  '苏州市',
  '重庆市',
  '天津市',
  '长沙市',
  '郑州市',
  '青岛市',
  '宁波市',
  '东莞市',
  '无锡市',
  '佛山市',
  '合肥市',
  '昆明市',
  '大连市',
  '福州市',
  '厦门市',
  '哈尔滨市',
  '济南市',
  '温州市',
  '沈阳市',
  '石家庄市',
  '南宁市',
  '常州市',
  '泉州市',
  '南昌市',
  '贵阳市',
  '太原市',
  '烟台市',
  '嘉兴市',
  '南通市',
  '金华市',
  '珠海市',
  '惠州州市',
  '徐州市',
  '海口市',
  '乌鲁木齐市',
  '兰州市',
  '潍坊市',
]

const pad = (n: number) => String(n).padStart(2, '0')
const datetime = () => {
  const y = 2022
  const m = rndInt(1, 4)
  const d = rndInt(1, 28)
  const hh = rndInt(0, 23)
  const mm = rndInt(0, 59)
  const ss = rndInt(0, 59)
  return `${y}-${pad(m)}-${pad(d)} ${pad(hh)}:${pad(mm)}:${pad(ss)}`
}

// 左中：用户总览（总数固定 698）
const genLeftTop = () => {
  const offlineNum = rndInt(0, 50)
  const totalNum = 698
  const alarmNum = rndInt(100, 1000)
  return {
    alarmNum,
    offlineNum,
    totalNum,
    onlineNum: totalNum - offlineNum,
  }
}

// 左中：设备总览（总数固定 368）
const genLeftCenter = () => {
  const offlineNum = rndInt(50, 100)
  const alarmNum = rndInt(20, 100)
  const lockNum = rndInt(10, 50)
  const totalNum = 368
  return {
    offlineNum,
    alarmNum,
    lockNum,
    totalNum,
    onlineNum: totalNum - offlineNum - lockNum - alarmNum,
  }
}

// 左下：设备列表
const genLeftBottom = () => {
  const list: any[] = []
  for (let i = 0; i < 20; i++) {
    list.push({
      provinceName: pick(PROVINCES),
      cityName: pick(CITIES),
      countyName: pick(CITIES),
      createTime: datetime(),
      deviceId: '6c512d754bbcd6d7cd86abce0e0cac58',
      gatewayno: 10000 + i,
      onlineState: rndInt(0, 1),
    })
  }
  return { list }
}

// 右上：报警次数
const genRightTop = () => {
  const base = ['2021-11', '2021-12', '2022-01', '2022-02', '2022-03', '2022-04']
  return {
    dateList: base,
    numList: Array.from({ length: 6 }, () => rndInt(0, 1000)),
    numList2: Array.from({ length: 6 }, () => rndInt(0, 1000)),
  }
}

// 右中：报警排名
const genRightCenter = () => {
  const raw: any[] = []
  const used: Record<string, boolean> = {}
  while (raw.length < 8) {
    const name = pick(CITIES)
    if (used[name]) continue
    used[name] = true
    raw.push({ value: rndInt(50, 1000), name })
  }
  return raw.sort((a, b) => b.value - a.value)
}

// 右下：告警列表
const genRightBottom = () => {
  const list: any[] = []
  for (let i = 0; i < 40; i++) {
    list.push({
      alertdetail: pick(['水浸告警', '温度过高', '电压异常', '通信中断', '设备离线']),
      alertname: pick(['水浸告警', '各种报警']),
      alertvalue: (rndInt(60, 200) + Math.random()).toFixed(2),
      createtime: '2022-04-19 08:38:33',
      deviceid: null,
      gatewayno: 10000 + i,
      phase: 'A1',
      sbInfo: pick([
        '请尽快处理该设备异常',
        '建议派单运维人员现场核查',
        '系统自动检测到运行状态异常',
      ]),
      terminalno: 100 + i,
      provinceName: pick(PROVINCES),
      cityName: pick(CITIES),
      countyName: pick(CITIES),
    })
  }
  return { list }
}

// 安装计划
const genCenterBottom = () => {
  const num = rndInt(26, 32)
  const category: string[] = []
  const barData: number[] = []
  for (let i = 0; i < num; i++) {
    category.push(pick(CITIES))
    barData.push(rndInt(10, 100))
  }
  const lineData: number[] = []
  const rateData: number[] = []
  for (let i = 0; i < num; i++) {
    const line = rndInt(0, 100) + barData[i]
    lineData.push(line)
    rateData.push(Number(((barData[i] / line) * 100).toFixed(0)))
  }
  return { category, barData, lineData, rateData }
}

// 地图分布
const genCenterMap = (param?: any) => {
  const regionCode = param?.regionCode || 'china'
  if (regionCode && regionCode !== 'china') {
    const dataList: any[] = []
    for (let i = 0; i < 100; i++) {
      dataList.push({ name: pick(CITIES), value: rndInt(1, 1000) })
    }
    return { dataList, regionCode }
  }
  const dataList: any[] = []
  const used: Record<string, boolean> = {}
  while (dataList.length < 12) {
    const name = pick(PROVINCES)
    if (used[name]) continue
    used[name] = true
    dataList.push({ name, value: rndInt(1, 1100) })
  }
  return { dataList, regionCode: 'china' }
}

const generators: Record<string, (param?: any) => any> = {
  leftTop: genLeftTop,
  leftCenter: genLeftCenter,
  leftBottom: genLeftBottom,
  rightTop: genRightTop,
  rightCenter: genRightCenter,
  rightBottom: genRightBottom,
  centerBottom: genCenterBottom,
  centerMap: genCenterMap,
}

export const currentGET = (key: string, param?: any): Promise<ApiResponse> => {
  return new Promise((resolve) => {
    const gen = generators[key]
    if (gen) {
      resolve({ success: true, data: gen(param) })
    } else {
      resolve({ success: false, msg: `未知接口：${key}`, data: null })
    }
  })
}

// 用于加载 public/map-geojson 下的地图 json（绝对路径）
export const GETNOBASE = (url: string): Promise<any> => {
  return fetch(url).then((res) => res.json())
}

export const urlObj: Record<string, string> = {}

// 兼容原接口形态（保留导出，避免隐藏引用报错）
export const currentGETPath = (key: string, _type: string | string[], _param?: any) =>
  currentGET(key, _param)
export const currentPUT = (_key: string, _param: any) =>
  Promise.resolve({ success: false, msg: '未实现', data: null })
export const currentPOST = (key: string, param?: any) => currentGET(key, param)
export const currentPOSTPath = (_key: string, _type: string, _param?: any) =>
  Promise.resolve({ success: false, msg: '未实现', data: null })
export const currentFILEPOST = (_key: string, _param?: any) =>
  Promise.resolve({ success: false, msg: '未实现', data: null })
export const currentApi = { currentPOST, currentGET }
