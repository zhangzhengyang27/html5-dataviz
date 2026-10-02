<!--
  数字动画组件 (CountTo Component)
  功能：实现数字从起始值到结束值的平滑动画过渡效果
  特点：
    - 使用 requestAnimationFrame 实现高性能动画
    - 支持缓动函数（easing）实现平滑过渡
    - 支持数字格式化（小数位、千位分隔符、前缀、后缀）
    - 支持倒计时模式（从大数到小数）
    - 支持暂停/恢复/重置动画
    - 支持自动播放和手动控制

  事件说明：
    - mountedCallback: 组件挂载完成时触发
    - callback: 动画完成时触发
-->
<template>
  <span>
    {{ displayValue }}
  </span>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'

type EasingFn = (t: number, b: number, c: number, d: number) => number

const props = withDefaults(
  defineProps<{
    startVal?: number
    endVal?: number
    duration?: number
    autoplay?: boolean
    decimals?: number
    /** 小数点符号 */
    decimal?: string
    /** 千位分隔符 */
    separator?: string
    /** 前缀（如货币符号） */
    prefix?: string
    /** 后缀（如单位） */
    suffix?: string
    /** 是否使用缓动函数 */
    useEasing?: boolean
    /** 自定义缓动函数 */
    easingFn?: EasingFn
  }>(),
  {
    startVal: 0,
    endVal: 2017,
    duration: 3000,
    autoplay: true,
    decimals: 0,
    decimal: '.',
    separator: ',',
    prefix: '',
    suffix: '',
    useEasing: true,
    easingFn: (t: number, b: number, c: number, d: number) => {
      if (d <= 0) return b + c
      return (c * (-Math.pow(2, (-10 * t) / d) + 1) * 1024) / 1023 + b
    },
  }
)

const emit = defineEmits<{
  mountedCallback: []
  callback: []
}>()

/** 本地起始值（用于动画） */
const localStartVal = ref(props.startVal)

/** 显示值（格式化后的字符串） */
const displayValue = ref('')

/** 当前打印值（用于动画计算） */
const printVal = ref(0)

/** 是否暂停 */
const paused = ref(false)

/** 本地持续时间 */
const localDuration = ref(props.duration)

/** 动画开始时间戳 */
const startTime = ref<number | null>(null)

/** 剩余时间 */
const remaining = ref(0)

/** requestAnimationFrame ID */
let rAF: number | null = null

/** 是否倒计时模式（startVal > endVal） */
const countDown = computed(() => props.startVal > props.endVal)

/**
 * 格式化数字
 * 添加小数位、千位分隔符、前缀、后缀
 */
const formatNumberValue = (num: number): string => {
  let formatted = num.toFixed(props.decimals)
  const parts = formatted.split('.')
  let integerPart = parts[0]
  const decimalPart = parts.length > 1 ? props.decimal + parts[1] : ''

  // 添加千位分隔符
  const rgx = /(\d+)(\d{3})/
  if (props.separator && Number.isNaN(Number(props.separator))) {
    while (rgx.test(integerPart)) {
      integerPart = integerPart.replace(rgx, '$1' + props.separator + '$2')
    }
  }

  return props.prefix + integerPart + decimalPart + props.suffix
}

/** 初始化显示值 */
displayValue.value = formatNumberValue(props.startVal)

/**
 * 动画计数函数
 * 使用 requestAnimationFrame 实现平滑动画
 */
const count = (timestamp: number) => {
  // 持续时间为 0 时直接显示最终值并结束动画
  if (localDuration.value <= 0) {
    printVal.value = props.endVal
    displayValue.value = formatNumberValue(props.endVal)
    emit('callback')
    return
  }

  if (startTime.value === null) {
    startTime.value = timestamp
  }
  const progress = timestamp - startTime.value
  remaining.value = localDuration.value - progress

  let currentValue: number

  if (props.useEasing) {
    if (countDown.value) {
      currentValue =
        localStartVal.value -
        props.easingFn(progress, 0, localStartVal.value - props.endVal, localDuration.value)
    } else {
      currentValue = props.easingFn(
        progress,
        localStartVal.value,
        props.endVal - localStartVal.value,
        localDuration.value
      )
    }
  } else {
    if (countDown.value) {
      currentValue =
        localStartVal.value -
        (localStartVal.value - props.endVal) * (progress / localDuration.value)
    } else {
      currentValue =
        localStartVal.value +
        (props.endVal - localStartVal.value) * (progress / localDuration.value)
    }
  }

  // 限制值范围
  if (countDown.value) {
    currentValue = currentValue < props.endVal ? props.endVal : currentValue
  } else {
    currentValue = currentValue > props.endVal ? props.endVal : currentValue
  }

  printVal.value = currentValue
  displayValue.value = formatNumberValue(currentValue)

  // 继续动画或完成
  if (progress < localDuration.value) {
    rAF = window.requestAnimationFrame(count)
  } else {
    emit('callback')
  }
}

/** 开始动画 */
const start = () => {
  localStartVal.value = props.startVal
  startTime.value = null
  localDuration.value = props.duration
  paused.value = false
  rAF = window.requestAnimationFrame(count)
}

/** 暂停动画 */
const pause = () => {
  if (rAF !== null) {
    window.cancelAnimationFrame(rAF)
    rAF = null
  }
}

/** 恢复动画 */
const resume = () => {
  startTime.value = null
  localDuration.value = remaining.value
  localStartVal.value = printVal.value
  rAF = window.requestAnimationFrame(count)
}

/** 暂停/恢复切换 */
const pauseResume = () => {
  if (paused.value) {
    resume()
    paused.value = false
  } else {
    pause()
    paused.value = true
  }
}

/** 重置动画 */
const reset = () => {
  startTime.value = null
  if (rAF !== null) {
    window.cancelAnimationFrame(rAF)
    rAF = null
  }
  displayValue.value = formatNumberValue(props.startVal)
}

/** 监听 startVal 变化 */
watch(
  () => props.startVal,
  () => {
    if (props.autoplay) {
      start()
    }
  }
)

/** 监听 endVal 变化 */
watch(
  () => props.endVal,
  () => {
    if (props.autoplay) {
      start()
    }
  }
)

/** 组件挂载时初始化 */
onMounted(() => {
  if (props.autoplay) {
    start()
  }
  emit('mountedCallback')
})

/** 组件卸载时清理 */
onUnmounted(() => {
  if (rAF !== null) {
    window.cancelAnimationFrame(rAF)
    rAF = null
  }
})

/** 暴露方法供父组件调用 */
defineExpose({
  start,
  pause,
  resume,
  pauseResume,
  reset,
})
</script>
