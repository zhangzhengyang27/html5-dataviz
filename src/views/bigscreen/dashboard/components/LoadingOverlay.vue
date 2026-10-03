<template>
  <div
    class="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-[rgba(2,3,8,0.9)] text-[#257dff] z-[100]"
  >
    <DatavLoading :width="48" :height="48" outside-color="#257dff" inside-color="#50e3c2">
      <span class="text-[14px]">Loading...</span>
    </DatavLoading>
  </div>
</template>

<script setup lang="ts">
import DatavLoading from '@/components/datav/DatavLoading.vue'
</script>
