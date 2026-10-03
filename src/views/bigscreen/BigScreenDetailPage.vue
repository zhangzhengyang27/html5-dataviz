<script setup lang="ts">
import { computed, defineAsyncComponent } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { bigscreenList } from '@/config/bigscreenData'
import { bigscreenComponentMap as componentMap } from '@/config/bigscreenComponents'
import EmptyState from '@/components/layout/EmptyState.vue'
import AppButton from '@/components/common/AppButton.vue'

defineOptions({
  name: 'BigScreenDetailPage',
})

const route = useRoute()
const router = useRouter()

// 预构建异步组件缓存，避免每次 computed 重新创建
const asyncComponents = new Map<string, ReturnType<typeof defineAsyncComponent>>()

function getAsyncComponent(id: string) {
  let comp = asyncComponents.get(id)
  if (!comp) {
    const loader = componentMap[id]
    if (!loader) return null
    comp = defineAsyncComponent(loader)
    asyncComponents.set(id, comp)
  }
  return comp
}

const screenId = computed(() => route.params.id as string)

const isValidScreen = computed(() => bigscreenList.some((s) => s.id === screenId.value))

const currentScreenComponent = computed(() => {
  if (!isValidScreen.value) return null
  return getAsyncComponent(screenId.value)
})

function goBack() {
  router.push({ name: 'BigScreenList' })
}
</script>

<template>
  <div class="w-full h-screen bg-background">
    <component :is="currentScreenComponent" v-if="currentScreenComponent" />
    <div v-else class="flex items-center justify-center h-full">
      <EmptyState type="not-found" title="大屏未找到" description="该大屏可能尚未迁移或不存在">
        <template #action>
          <AppButton variant="primary" @click="goBack">返回列表</AppButton>
        </template>
      </EmptyState>
    </div>
  </div>
</template>
