<!--
  中国地图数据可视化组件 (ChinaMap Component)
  功能：展示中国地图数据可视化，包含多个城市（长春、青岛、成都）的销售数据统计
  特点：
    - 使用 ECharts 地图展示中国各省市销售数据
    - 支持时间轴轮播切换不同城市的数据
    - 包含散点图、地图、动态散点图、飞线图和柱状图多种图表类型
    - 地图支持缩放和拖拽操作
    - 自动轮播展示不同城市数据（每 3 秒切换一次）
  组件依赖：
    - echarts: ECharts 核心库
    - echarts-gl: ECharts GL 扩展库（用于 3D 图表）
    - vue-echarts: Vue 3 的 ECharts 组件封装
  数据说明：
    - data: GeoJSON 格式的中国地图数据，用于注册地图
-->
<template>
  <div class="w-full h-full box-border">
    <!-- 加载状态 -->
    <div
      v-if="!ready"
      class="flex items-center justify-center w-full h-full text-[36px] bg-[rgb(48,48,48)]"
    >
      加载中...
    </div>

    <!-- 地图图表 -->
    <v-chart v-else-if="options" class="w-full h-full" :option="options" />
  </div>
</template>

<script setup>
import { ref, watch, nextTick } from 'vue'
import * as echarts from 'echarts'
import 'echarts-gl'
import { geoGpsMap, geoCoordMap, salesData, colors } from '@/utils/map-data'

/**
 * 组件属性定义
 */
const props = defineProps({
  /**
   * GeoJSON 格式的中国地图数据
   * @type {Object}
   */
  data: {
    type: Object,
    default: null,
  },
})

/** 是否准备就绪 */
const ready = ref(false)

/** ECharts 图表配置 */
const options = ref(null)

/** 颜色索引 */
const colorIndex = 0

/** 城市年份数组 */
const years = ['长春', '长春', '青岛', '青岛', '成都', '成都']

// ==================== 工具函数 ====================

/**
 * 转换数据格式，将省市名称转换为地图坐标点
 * @param {Array} data - 原始数据数组
 * @returns {Array} 转换后的数据数组，包含坐标和数值
 */
const convertData = (data) => {
  const res = []
  for (let i = 0; i < data.length; i++) {
    const geoCoord = geoCoordMap[data[i].name]
    if (geoCoord) {
      res.push({
        name: data[i].name,
        value: geoCoord.concat(data[i].value),
      })
    }
  }
  return res
}

/**
 * 转换为飞线数据格式
 * @param {Array} data - 原始数据数组
 * @param {Array} gps - GPS 坐标 [经度, 纬度]
 * @returns {Array} 转换后的飞线数据数组
 */
const convertToLineData = (data, gps) => {
  const res = []
  for (let i = 0; i < data.length; i++) {
    const dataItem = data[i]
    const toCoord = geoCoordMap[dataItem.name]
    const fromCoord = gps
    if (fromCoord && toCoord) {
      res.push([
        {
          coord: fromCoord,
          value: dataItem.value,
        },
        {
          coord: toCoord,
        },
      ])
    }
  }
  return res
}

/**
 * 处理地图数据
 * @param {Object} geoJson - GeoJSON 格式的地图数据
 * @returns {Object} ECharts 图表配置对象
 */
const processMapData = (geoJson) => {
  // 注册地图
  echarts.registerMap('china', geoJson)

  // 初始化地图数据数组
  const mapData = [[], [], [], [], [], []]
  const categoryData = []
  const barData = []

  // 数据处理：将销售数据转换为地图数据格式
  const dataMapping = [
    { year: '长春', value: 'd1', value1: 'd1' },
    { year: '长春', value: 'd1', value1: 'd2' },
    { year: '青岛', value: 'd3', value1: 'd3' },
    { year: '青岛', value: 'd3', value1: 'd4' },
    { year: '成都', value: 'd5', value1: 'd5' },
    { year: '成都', value: 'd5', value1: 'd6' },
  ]

  // 生成地图数据
  for (const key in geoCoordMap) {
    for (let i = 0; i < dataMapping.length; i++) {
      const mapping = dataMapping[i]
      const valueData = salesData[mapping.value]
      const value1Data = salesData[mapping.value1]
      mapData[i].push({
        year: mapping.year,
        name: key,
        value: (valueData[key] || 0) / 100,
        value1: (value1Data[key] || 0) / 100,
      })
    }
  }

  // 排序并生成柱状图数据
  for (let i = 0; i < mapData.length; i++) {
    mapData[i].sort((a, b) => a.value - b.value)
    barData.push([])
    categoryData.push([])
    for (let j = 0; j < mapData[i].length; j++) {
      barData[i].push(mapData[i][j].value1)
      categoryData[i].push(mapData[i][j].name)
    }
  }

  // 构建基础配置
  const baseOption = {
    animation: true,
    animationDuration: 1000,
    animationEasing: 'cubicInOut',
    animationDurationUpdate: 1000,
    animationEasingUpdate: 'cubicInOut',
    grid: {
      right: '5%',
      top: '15%',
      bottom: '15%',
      width: '20%',
    },
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'shadow',
        shadowStyle: {
          color: 'rgba(150,150,150,0.1)',
        },
      },
    },
    geo: {
      show: true,
      map: 'china',
      roam: true,
      zoom: 1.1,
      center: [113.83531246, 34.0267395887],
      label: {
        emphasis: {
          show: false,
        },
      },
      itemStyle: {
        normal: {
          borderColor: 'rgba(147, 235, 248, 1)',
          borderWidth: 1,
          areaColor: {
            type: 'radial',
            x: 0.5,
            y: 0.5,
            r: 0.8,
            colorStops: [
              {
                offset: 0,
                color: 'rgba(147, 235, 248, 0)',
              },
              {
                offset: 1,
                color: 'rgba(147, 235, 248, .2)',
              },
            ],
            globalCoord: false,
          },
          shadowColor: 'rgba(128, 217, 248, 1)',
          shadowOffsetX: -2,
          shadowOffsetY: 2,
          shadowBlur: 10,
        },
        emphasis: {
          areaColor: '#389BB7',
          borderWidth: 0,
        },
      },
    },
  }

  // 构建时间轴配置
  const timelineOption = {
    timeline: {
      data: years,
      axisType: 'category',
      autoPlay: true,
      playInterval: 3000,
      left: '10%',
      right: '5%',
      bottom: '3%',
      width: '80%',
      label: {
        normal: {
          textStyle: {
            color: '#ddd',
          },
        },
        emphasis: {
          textStyle: {
            color: '#fff',
          },
        },
      },
      symbolSize: 10,
      lineStyle: {
        color: '#555',
      },
      checkpointStyle: {
        borderColor: '#777',
        borderWidth: 2,
      },
      controlStyle: {
        showNextBtn: true,
        showPrevBtn: true,
        normal: {
          color: '#666',
          borderColor: '#666',
        },
        emphasis: {
          color: '#aaa',
          borderColor: '#aaa',
        },
      },
    },
    baseOption,
    options: [],
  }

  // 为每个时间点生成配置
  for (let n = 0; n < years.length; n++) {
    timelineOption.options.push({
      backgroundColor: '#424446',
      title: [
        {
          text: '慕课外卖销售大盘',
          subtext: '数据由慕课外卖大数据提供',
          left: '2%',
          top: '2%',
          textStyle: {
            color: '#fff',
            fontSize: 35,
            fontWeight: 700,
          },
        },
        {
          id: 'statistic',
          text: years[n] + '销售额统计情况',
          left: '75%',
          top: '8%',
          textStyle: {
            color: '#fff',
            fontSize: 25,
          },
        },
      ],
      xAxis: {
        type: 'value',
        scale: true,
        position: 'top',
        min: 0,
        boundaryGap: false,
        splitLine: {
          show: false,
        },
        axisLine: {
          show: false,
        },
        axisTick: {
          show: false,
        },
        axisLabel: {
          margin: 2,
          textStyle: {
            color: '#aaa',
          },
        },
      },
      yAxis: {
        type: 'category',
        nameGap: 16,
        axisLine: {
          show: true,
          lineStyle: {
            color: '#ddd',
          },
        },
        axisTick: {
          show: false,
          lineStyle: {
            color: '#ddd',
          },
        },
        axisLabel: {
          interval: 0,
          textStyle: {
            color: '#ddd',
          },
        },
        data: categoryData[n],
      },
      series: [
        {
          name: 'light',
          type: 'scatter',
          coordinateSystem: 'geo',
          data: convertData(mapData[n]),
          symbolSize: (val) => val[2] / 10,
          label: {
            normal: {
              formatter: '{b}',
              position: 'right',
              show: true,
            },
            emphasis: {
              show: true,
            },
          },
          itemStyle: {
            normal: {
              color: colors[colorIndex][n],
            },
          },
        },
        {
          type: 'map',
          map: 'china',
          geoIndex: 0,
          aspectScale: 0.75,
          showLegendSymbol: false,
          label: {
            normal: {
              show: false,
            },
            emphasis: {
              show: false,
              textStyle: {
                color: '#fff',
              },
            },
          },
          roam: true,
          itemStyle: {
            normal: {
              areaColor: '#031525',
              borderColor: '#FFFFFF',
            },
            emphasis: {
              areaColor: '#2B91B7',
            },
          },
          animation: false,
          data: mapData,
        },
        {
          type: 'effectScatter',
          coordinateSystem: 'geo',
          data: convertData(mapData[n].sort((a, b) => b.value - a.value).slice(0, 20)),
          symbolSize: (val) => val[2] / 10,
          showEffectOn: 'render',
          rippleEffect: {
            brushType: 'stroke',
          },
          hoverAnimation: true,
          label: {
            normal: {
              formatter: '{b}',
              position: 'right',
              show: true,
            },
          },
          itemStyle: {
            normal: {
              color: colors[colorIndex][n],
              shadowBlur: 10,
              shadowColor: colors[colorIndex][n],
            },
          },
          zlevel: 1,
        },
        {
          type: 'lines',
          zlevel: 2,
          effect: {
            show: true,
            period: 4,
            trailLength: 0.02,
            symbol: 'arrow',
            symbolSize: 3,
          },
          lineStyle: {
            normal: {
              color: colors[colorIndex][n],
              width: 0.1,
              opacity: 0.5,
              curveness: 0.3,
            },
          },
          data: convertToLineData(mapData[n], geoGpsMap[n + 1]),
        },
        {
          zlevel: 1.5,
          type: 'bar',
          symbol: 'none',
          itemStyle: {
            normal: {
              color: colors[colorIndex][n],
            },
          },
          data: barData[n],
        },
      ],
    })
  }

  return timelineOption
}

/**
 * 初始化图表
 * @param {Object} geoJson - GeoJSON 格式的地图数据
 */
const initChart = (geoJson) => {
  if (!geoJson) {
    ready.value = false
    return
  }

  // 验证 GeoJSON 数据格式
  if (!geoJson.type || !geoJson.features || geoJson.features.length === 0) {
    ready.value = false
    return
  }

  try {
    ready.value = true
    nextTick(() => {
      options.value = processMapData(geoJson)
    })
  } catch {
    ready.value = false
  }
}

/**
 * 监听 data 变化，初始化图表
 */
watch(
  () => props.data,
  (newData) => {
    if (newData) {
      initChart(newData)
    } else {
      ready.value = false
    }
  },
  { immediate: true }
)
</script>
