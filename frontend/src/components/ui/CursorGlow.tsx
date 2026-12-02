import { useEffect, useRef } from 'react'

/**
 * Soft GPU-composited cursor glow using requestAnimationFrame lerp smoothing.
 * Runs outside React state so pointer movement causes zero component re-renders.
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
      // Silky inertial follow: inner core tracks closely, outer halo trails softly
      outerX += (targetX - outerX) * 0.1
      outerY += (targetY - outerY) * 0.1
      innerX += (targetX - innerX) * 0.22
      innerY += (targetY - innerY) * 0.22

      if (outerRef.current) {
        outerRef.current.style.transform = `translate3d(${outerX - 220}px, ${outerY - 220}px, 0)`
      }
      if (innerRef.current) {
        innerRef.current.style.transform = `translate3d(${innerX - 95}px, ${innerY - 95}px, 0)`
      }

      const settled =
        Math.abs(targetX - outerX) < 0.25 &&
        Math.abs(targetY - outerY) < 0.25 &&
        Math.abs(targetX - innerX) < 0.25 &&
        Math.abs(targetY - innerY) < 0.25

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
      {/* Outer soft ambient halo */}
      <div
        ref={outerRef}
        style={{
          opacity: 0,
          willChange: 'transform, opacity',
        }}
        className="absolute top-0 left-0 h-[440px] w-[440px] rounded-full bg-[radial-gradient(circle,rgba(129,140,248,0.16)_0%,rgba(56,189,248,0.08)_42%,transparent_72%)] transition-opacity duration-500 ease-out dark:bg-[radial-gradient(circle,rgba(139,92,246,0.22)_0%,rgba(34,211,238,0.11)_44%,transparent_74%)]"
      />

      {/* Inner cute warm-pastel core */}
      <div
        ref={innerRef}
        style={{
          opacity: 0,
          willChange: 'transform, opacity',
        }}
        className="absolute top-0 left-0 h-[190px] w-[190px] rounded-full bg-[radial-gradient(circle,rgba(244,114,182,0.14)_0%,rgba(167,139,250,0.09)_48%,transparent_75%)] transition-opacity duration-300 ease-out dark:bg-[radial-gradient(circle,rgba(244,114,182,0.18)_0%,rgba(129,140,248,0.12)_48%,transparent_75%)]"
      />
    </div>
  )
}
