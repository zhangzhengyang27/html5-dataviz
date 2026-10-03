<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import * as echarts from 'echarts'

const chartRef = ref<HTMLDivElement | null>(null)
let chartInstance: echarts.ECharts | null = null
let handleResize: (() => void) | null = null

// 在顶层注册 onUnmounted，避免 async setup 中的生命周期警告
onUnmounted(() => {
  if (handleResize) window.removeEventListener('resize', handleResize)
  chartInstance?.dispose()
  chartInstance = null
})

const timelineData = [
  {
    time: 2020,
    data: [
      { name: '美国', value: [1025000, 31.222, '美国'] },
      { name: '俄国', value: [433412, 13.202, '俄国'] },
      { name: 'Japan', value: [209071, 6.369, '日本'] },
      { name: 'Germany', value: [208867, 6.362, '德国'] },
      { name: 'France', value: [146982, 4.477, '法国'] },
      { name: 'United Kingdom', value: [124970, 3.807, '英国'] },
      { name: 'Italy', value: [109260, 3.328, '意大利'] },
      { name: 'China', value: [91506, 2.787, '中国'] },
      { name: 'Canada', value: [86303, 2.629, '加拿大'] },
      { name: 'India', value: [61470, 1.873, '印度'] },
    ],
  },
  {
    time: 2019,
    data: [
      { name: 'United States of America', value: [2768900, 23.337, '美国'] },
      { name: 'Japan', value: [1086988, 9.027, '日本'] },
      { name: 'Russia', value: [940038, 7.923, '俄国'] },
      { name: 'Germany', value: [919651, 6.253, '德国'] },
      { name: 'France', value: [691157, 5.825, '法国'] },
      { name: 'United Kingdom', value: [541917, 4.567, '英国'] },
      { name: 'Italy', value: [459811, 3.875, '意大利'] },
      { name: 'China', value: [306520, 2.583, '中国'] },
      { name: 'Canada', value: [268889, 2.266, '加拿大'] },
      { name: 'Mexico', value: [227664, 1.919, '墨西哥'] },
    ],
  },
  {
    time: 2018,
    data: [
      { name: 'United States of America', value: [5754800, 25.921, '美国'] },
      { name: 'Japan', value: [3103698, 13.774, '日本'] },
      { name: 'Germany', value: [1714447, 7.722, '德国'] },
      { name: 'France', value: [1244419, 5.605, '法国'] },
      { name: 'Italy', value: [1133465, 5.105, '意大利'] },
      { name: 'United Kingdom', value: [1012617, 4.561, '英国'] },
      { name: 'Russia', value: [775810, 3.501, '俄国'] },
      { name: 'Canada', value: [582735, 2.625, '加拿大'] },
      { name: 'Spain', value: [520938, 2.346, '西班牙'] },
      { name: 'China', value: [404494, 1.822, '中国'] },
    ],
  },
  {
    time: 2017,
    data: [
      { name: 'United States of America', value: [9898800, 30.659, '美国'] },
      { name: 'Japan', value: [4731199, 14.456, '日本'] },
      { name: 'Germany', value: [1886400, 5.843, '德国'] },
      { name: 'United Kingdom', value: [1477132, 4.575, '英国'] },
      { name: 'France', value: [1326333, 4.108, '法国'] },
      { name: 'China', value: [1192836, 3.695, '中国'] },
      { name: 'Italy', value: [1097343, 3.399, '意大利'] },
      { name: 'Canada', value: [724914, 2.245, '加拿大'] },
      { name: 'Brazil', value: [644729, 1.997, '巴西'] },
      { name: 'Mexico', value: [636731, 1.972, '墨西哥'] },
    ],
  },
  {
    time: 2016,
    data: [
      { name: 'United States of America', value: [14419600, 22.679, '美国'] },
      { name: 'China', value: [5951462, 9.36, '中国'] },
      { name: 'Japan', value: [5488424, 8.632, '日本'] },
      { name: 'Germany', value: [3306028, 5.2, '德国'] },
      { name: 'France', value: [2565755, 4.035, '法国'] },
      { name: 'United Kingdom', value: [2266049, 3.564, '英国'] },
      { name: 'Brazil', value: [2143035, 3.371, '巴西'] },
      { name: 'Italy', value: [2056941, 3.235, '意大利'] },
      { name: 'India', value: [1678297, 2.64, '印度'] },
      { name: 'Canada', value: [1577040, 2.48, '加拿大'] },
    ],
  },
]

onMounted(async () => {
  if (!chartRef.value) return

  // 注册世界地图
  const worldGeoJson = await import('@/assets/geo/world.json')
  echarts.registerMap('world', worldGeoJson.default as unknown as Parameters<typeof echarts.registerMap>[1])

  chartInstance = echarts.init(chartRef.value)

  const option: echarts.EChartsCoreOption = {
    baseOption: {
      animationDurationUpdate: 1000,
      animationEasingUpdate: 'quinticInOut',
      timeline: {
        orient: 'vertical',
        autoPlay: true,
        inverse: true,
        playInterval: 5000,
        left: null as unknown as string,
        right: 5,
        top: 20,
        bottom: 20,
        width: 46,
        height: null as unknown as number,
        label: {
          normal: {
            textStyle: { color: '#ddd' },
          },
          emphasis: {
            textStyle: { color: '#fff' },
          },
        },
        symbol: 'none',
        lineStyle: { color: '#555' },
        checkpointStyle: {
          color: '#bbb',
          borderColor: '#777',
          borderWidth: 1,
        },
        controlStyle: {
          showNextBtn: false,
          showPrevBtn: false,
          normal: {
            color: '#666',
            borderColor: '#666',
          },
          emphasis: {
            color: '#aaa',
            borderColor: '#aaa',
          },
        },
        data: timelineData.map((ele) => ele.time),
        // 收敛到 v5 官方 timeline 类型：遗留键名（normal/emphasis 嵌套等）由运行时兼容
      } as echarts.TimelineComponentOption,
      tooltip: {
        formatter: function (params: unknown) {
          const p = params as { data?: { value: (string | number)[] } }
          if (p.data && 'value' in p.data) {
            return p.data.value[2] + ': ' + p.data.value[0]
          }
          return ''
        },
      },
      grid: {
        left: '12%',
        right: '45%',
        top: '70%',
        bottom: 20,
      },
      xAxis: {},
      yAxis: {},
      series: [
        {
          id: 'map',
          type: 'map',
          map: 'world',
          top: '10%',
          bottom: '25%',
          left: 10,
          itemStyle: {
            normal: {
              areaColor: '#323c48',
              borderColor: '#404a59',
            },
            emphasis: {
              label: { show: true },
              areaColor: 'rgba(255,255,255, 0.5)',
            },
          },
          data: [],
        },
        {
          id: 'bar',
          type: 'bar',
          tooltip: { show: false },
          label: {
            normal: {
              show: true,
              position: 'right',
              textStyle: { color: '#ddd' },
            },
          },
          data: [],
        },
        {
          id: 'pie',
          type: 'pie',
          radius: ['8%', '20%'],
          center: ['75%', '85%'],
          roseType: 'radius',
          tooltip: {
            formatter: '{b} {d}%',
          },
          data: [],
          label: {
            normal: {
              textStyle: { color: '#ddd' },
            },
          },
          labelLine: {
            normal: {
              lineStyle: { color: '#ddd' },
            },
          },
          itemStyle: {
            normal: {
              borderColor: 'rgba(0,0,0,0.3)',
              borderWidth: 1,
            },
          },
        },
      ],
    },
    options: [] as echarts.EChartsCoreOption[],
  }

  for (let i = 0; i < timelineData.length; i++) {
    const data = timelineData[i].data
    let restPercent = 100
    let restValue = 0
    data.forEach((ele) => {
      restPercent = restPercent - (ele.value[1] as number)
    })
    restValue = (data[0].value[0] as number) * (restPercent / (data[0].value[1] as number))

    const opt: echarts.EChartsCoreOption = {
      visualMap: [
        {
          dimension: 0,
          left: 10,
          itemWidth: 12,
          min: data[9].value[0] as number,
          max: data[0].value[0] as number,
          text: ['High', 'Low'],
          textStyle: { color: '#ddd' },
          inRange: {
            color: ['lightskyblue', 'yellow', 'orangered', 'red'],
          },
        },
      ],
      xAxis: {
        type: 'value',
        boundaryGap: [0, 0.1],
        axisLabel: { show: false },
      },
      yAxis: {
        type: 'category',
        axisLabel: {
          textStyle: { color: '#ddd' },
        },
        data: data.map((ele) => ele.value[2] as string).reverse(),
      },
      series: [
        {
          id: 'map',
          data: data as unknown as echarts.SeriesOption['data'],
        },
        {
          id: 'bar',
          data: data.map((ele) => ele.value[0]).sort((a, b) => (a as number) - (b as number)),
        },
        {
          id: 'pie',
          data: [
            ...data.map((ele) => ({
              name: ele.value[2] as string,
              value: ele.value,
            })),
            { name: '其他国家', value: restValue },
          ] as unknown as echarts.SeriesOption['data'],
        },
      ],
    }
    ;(option.options as echarts.EChartsCoreOption[]).push(opt)
  }

  chartInstance.setOption(option)

  handleResize = () => chartInstance?.resize()
  window.addEventListener('resize', handleResize)
})
</script>

<template>
  <div ref="chartRef" class="w-full h-full" />
</template>
