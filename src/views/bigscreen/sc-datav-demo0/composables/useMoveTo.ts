import { ref, onMounted, onUnmounted } from 'vue'
import { gsap } from 'gsap'

type Direction = 'toBottom' | 'toTop' | 'toLeft' | 'toRight'

export function useMoveTo(direction: Direction, duration = 1, delay = 0, fixedTransform = '') {
  const eleRef = ref<HTMLElement | null>(null)
  let tween: gsap.core.Tween | null = null

  const restart = (includeDelay = true) => {
    tween?.restart(includeDelay)
  }

  const reverse = () => {
    tween?.reverse()
  }

  onMounted(() => {
    if (!eleRef.value) return

    const transformFrom = {
      toTop: 'translate(0px, 100%)',
      toBottom: 'translate(0px, -100%)',
      toLeft: 'translate(100%, 0px)',
      toRight: 'translate(-100%, 0px)',
    }[direction]

    tween = gsap.fromTo(
      eleRef.value,
      {
        opacity: 0,
        transform: `${transformFrom} ${fixedTransform}`.trim(),
      },
      {
        opacity: 1,
        transform: `translate(0px, 0px) ${fixedTransform}`.trim(),
        duration,
        delay,
      }
    )
    tween.pause()
  })

  onUnmounted(() => {
    tween?.kill()
  })

  return { ref: eleRef, restart, reverse }
}
