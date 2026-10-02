<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { gsap } from 'gsap'

interface Props {
  value: number
  duration?: number
  delay?: number
  options?: Intl.NumberFormatOptions
}

const props = withDefaults(defineProps<Props>(), {
  duration: 2,
  delay: 0,
})

const elRef = ref<HTMLDivElement | null>(null)
const fromVal = ref({ current: 0 })
let tween: gsap.core.Tween | null = null
let observer: IntersectionObserver | null = null

onMounted(() => {
  if (!elRef.value) return

  observer = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting) {
        tween = gsap.to(fromVal.value, {
          current: props.value,
          duration: props.duration,
          delay: props.delay,
          ease: 'power1.out',
          onUpdate() {
            if (elRef.value) {
              elRef.value.textContent = fromVal.value.current.toLocaleString('zh-CN', props.options)
            }
          },
        })
      }
    },
    { threshold: 0.1 }
  )

  observer.observe(elRef.value)
})

onUnmounted(() => {
  tween?.kill()
  observer?.disconnect()
})
</script>

<template>
  <div ref="elRef">0</div>
</template>
