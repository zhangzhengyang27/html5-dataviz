/**
 * 大屏 ECharts 暗色主题
 */

export const darkEchartsTheme = {
  color: ['#257dff', '#50e3c2', '#f5a623', '#ff6b6b', '#7ed321', '#4a90e2', '#bd10e0', '#9013fe'],
  backgroundColor: 'transparent',
  textStyle: {
    fontFamily: 'Geist, system-ui, sans-serif',
  },
  title: {
    textStyle: {
      color: '#d3d6dd',
    },
    subtextStyle: {
      color: '#9e9e9e',
    },
  },
  line: {
    itemStyle: {
      borderWidth: 1,
    },
    lineStyle: {
      width: 2,
    },
    symbolSize: 4,
    symbol: 'emptyCircle',
    smooth: true,
  },
  radar: {
    itemStyle: {
      borderWidth: 1,
    },
    lineStyle: {
      width: 2,
    },
    symbolSize: 4,
    symbol: 'emptyCircle',
    smooth: true,
  },
  bar: {
    itemStyle: {
      barBorderWidth: 0,
      barBorderColor: '#ccc',
    },
  },
  pie: {
    itemStyle: {
      borderWidth: 0,
      borderColor: '#ccc',
    },
  },
  categoryAxis: {
    axisLine: {
      show: true,
      lineStyle: {
        color: 'rgba(211, 214, 222, 0.2)',
      },
    },
    axisTick: {
      show: false,
    },
    axisLabel: {
      show: true,
      color: '#9e9e9e',
    },
    splitLine: {
      show: false,
    },
    splitArea: {
      show: false,
    },
  },
  valueAxis: {
    axisLine: {
      show: false,
    },
    axisTick: {
      show: false,
    },
    axisLabel: {
      show: true,
      color: '#9e9e9e',
    },
    splitLine: {
      show: true,
      lineStyle: {
        color: 'rgba(211, 214, 222, 0.1)',
      },
    },
    splitArea: {
      show: false,
    },
  },
  logAxis: {
    axisLine: {
      show: false,
    },
    axisTick: {
      show: false,
    },
    axisLabel: {
      show: true,
      color: '#9e9e9e',
    },
    splitLine: {
      show: true,
      lineStyle: {
        color: 'rgba(211, 214, 222, 0.1)',
      },
    },
    splitArea: {
      show: false,
    },
  },
  timeAxis: {
    axisLine: {
      show: true,
      lineStyle: {
        color: 'rgba(211, 214, 222, 0.2)',
      },
    },
    axisTick: {
      show: false,
    },
    axisLabel: {
      show: true,
      color: '#9e9e9e',
    },
    splitLine: {
      show: false,
    },
    splitArea: {
      show: false,
    },
  },
  toolbox: {
    iconStyle: {
      borderColor: '#9e9e9e',
    },
    emphasis: {
      iconStyle: {
        borderColor: '#d3d6dd',
      },
    },
  },
  legend: {
    textStyle: {
      color: '#d3d6dd',
    },
  },
  tooltip: {
    backgroundColor: 'rgba(19, 25, 47, 0.9)',
    borderColor: 'rgba(37, 125, 255, 0.3)',
    textStyle: {
      color: '#d3d6dd',
    },
    axisPointer: {
      lineStyle: {
        color: 'rgba(37, 125, 255, 0.5)',
      },
    },
  },
}
