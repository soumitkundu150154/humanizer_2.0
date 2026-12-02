import { useEffect, useRef } from 'react'

/**
 * Ultra-soft, minimal GPU-composited cursor glow using requestAnimationFrame
 * lerp smoothing. Zero React re-renders during pointer movement.
 */
export function CursorGlow() {
  const outerRef = useRef<HTMLDivElement | null>(null)
  const innerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (typeof window === 'undefined') return

    const supportsFinePointer = window.matchMedia('(pointer: fine)').matches
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches

    if (!supportsFinePointer || prefersReducedMotion) {
      return
    }

    let targetX = window.innerWidth / 2
    let targetY = window.innerHeight / 2
    let outerX = targetX
    let outerY = targetY
    let innerX = targetX
    let innerY = targetY
    let isVisible = false
    let rafId = 0

    const setOpacity = (opacity: string) => {
      if (outerRef.current) outerRef.current.style.opacity = opacity
      if (innerRef.current) innerRef.current.style.opacity = opacity
    }

    const animate = () => {
      // Extra-smooth, unhurried inertial glide
      outerX += (targetX - outerX) * 0.08
      outerY += (targetY - outerY) * 0.08
      innerX += (targetX - innerX) * 0.14
      innerY += (targetY - innerY) * 0.14

      if (outerRef.current) {
        outerRef.current.style.transform = `translate3d(${outerX - 260}px, ${outerY - 260}px, 0)`
      }
      if (innerRef.current) {
        innerRef.current.style.transform = `translate3d(${innerX - 130}px, ${innerY - 130}px, 0)`
      }

      const settled =
        Math.abs(targetX - outerX) < 0.2 &&
        Math.abs(targetY - outerY) < 0.2 &&
        Math.abs(targetX - innerX) < 0.2 &&
        Math.abs(targetY - innerY) < 0.2

      if (!settled) {
        rafId = window.requestAnimationFrame(animate)
      } else {
        rafId = 0
      }
    }

    const scheduleFrame = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(animate)
      }
    }

    const handlePointerMove = (event: PointerEvent) => {
      targetX = event.clientX
      targetY = event.clientY
      if (!isVisible) {
        isVisible = true
        outerX = targetX
        outerY = targetY
        innerX = targetX
        innerY = targetY
        setOpacity('1')
      }
      scheduleFrame()
    }

    const handlePointerLeave = () => {
      isVisible = false
      setOpacity('0')
    }

    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    document.addEventListener('mouseleave', handlePointerLeave)

    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      document.removeEventListener('mouseleave', handlePointerLeave)
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId)
      }
    }
  }, [])

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Minimal, wide diffused ambient mist */}
      <div
        ref={outerRef}
        style={{
          opacity: 0,
          willChange: 'transform, opacity',
        }}
        className="absolute top-0 left-0 h-[520px] w-[520px] rounded-full blur-2xl bg-[radial-gradient(circle,rgba(129,140,248,0.06)_0%,rgba(56,189,248,0.03)_42%,transparent_72%)] transition-opacity duration-700 ease-out dark:bg-[radial-gradient(circle,rgba(139,92,246,0.095)_0%,rgba(56,189,248,0.045)_42%,transparent_74%)]"
      />

      {/* Whisper-soft pastel center tint */}
      <div
        ref={innerRef}
        style={{
          opacity: 0,
          willChange: 'transform, opacity',
        }}
        className="absolute top-0 left-0 h-[260px] w-[260px] rounded-full blur-xl bg-[radial-gradient(circle,rgba(244,114,182,0.05)_0%,rgba(167,139,250,0.025)_48%,transparent_76%)] transition-opacity duration-500 ease-out dark:bg-[radial-gradient(circle,rgba(244,114,182,0.075)_0%,rgba(129,140,248,0.045)_48%,transparent_76%)]"
      />
    </div>
  )
}
