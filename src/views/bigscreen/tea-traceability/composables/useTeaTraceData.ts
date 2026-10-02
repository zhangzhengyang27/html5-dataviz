import { ref, computed } from 'vue'

export interface TraceData {
  code: number[][][]
  product: number[][][]
}

interface TraceStat {
  label: string
  value: number
  unit: string
  active: boolean
}

type CodeType = 'enterprise' | 'product'
type TimeRange = 'day' | 'month' | 'year'
type Metric = 'code' | 'sales' | 'trace'

export function useTeaTraceData(data: TraceData) {
  const codeType = ref<CodeType>('enterprise')
  const timeRange = ref<TimeRange>('day')
  const activeMetric = ref<Metric>('code')

  const currentData = computed(() => {
    const typeKey = codeType.value === 'enterprise' ? 'code' : 'product'
    const timeIdx = timeRange.value === 'day' ? 0 : timeRange.value === 'month' ? 1 : 2
    const metricIdx = activeMetric.value === 'code' ? 0 : activeMetric.value === 'sales' ? 1 : 2
    return data[typeKey][timeIdx][metricIdx]
  })

  const stats = computed<TraceStat[]>(() => {
    const typeKey = codeType.value === 'enterprise' ? 'code' : 'product'
    const timeIdx = timeRange.value === 'day' ? 0 : timeRange.value === 'month' ? 1 : 2
    const slice = data[typeKey][timeIdx]
    return [
      { label: '赋码量', value: slice[0][0], unit: '个', active: activeMetric.value === 'code' },
      { label: '销售量', value: slice[1][0], unit: '吨', active: activeMetric.value === 'sales' },
      {
        label: '消费者追溯量',
        value: slice[2][0],
        unit: '次',
        active: activeMetric.value === 'trace',
      },
    ]
  })

  function setCodeType(type: CodeType) {
    codeType.value = type
    activeMetric.value = 'code'
  }

  function setTimeRange(range: TimeRange) {
    timeRange.value = range
    activeMetric.value = 'code'
  }

  function setActiveMetric(metric: Metric) {
    activeMetric.value = metric
  }

  return {
    codeType,
    timeRange,
    activeMetric,
    currentData,
    stats,
    setCodeType,
    setTimeRange,
    setActiveMetric,
  }
}
