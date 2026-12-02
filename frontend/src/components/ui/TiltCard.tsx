import { type ReactNode, useEffect, useRef } from 'react'
import { joinClasses } from '../../utils/cn.ts'

interface TiltCardProps {
  children: ReactNode
  className?: string
  maxTilt?: number
  pauseOnInputFocus?: boolean
}

/**
 * Subtle GPU-composited 3D tilt container with a soft specular sheen on hover.
 * Automatically stays level while typing inside textareas/inputs or on touch/reduced-motion.
 */
export function TiltCard({
  children,
  className,
  maxTilt = 1.25,
  pauseOnInputFocus = true,
}: TiltCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null)
  const sheenRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const card = cardRef.current
    if (!card || typeof window === 'undefined') return

    const supportsFinePointer = window.matchMedia('(pointer: fine)').matches
    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches

    if (!supportsFinePointer || prefersReducedMotion) {
      return
    }

    let targetRx = 0
    let targetRy = 0
    let targetLift = 0
    let currentRx = 0
    let currentRy = 0
    let currentLift = 0
    let rafId = 0

    const animate = () => {
      currentRx += (targetRx - currentRx) * 0.12
      currentRy += (targetRy - currentRy) * 0.12
      currentLift += (targetLift - currentLift) * 0.12

      card.style.transform = `perspective(1200px) translate3d(0, ${currentLift.toFixed(2)}px, 0) rotateX(${currentRx.toFixed(3)}deg) rotateY(${currentRy.toFixed(3)}deg)`

      const settled =
        Math.abs(targetRx - currentRx) < 0.01 &&
        Math.abs(targetRy - currentRy) < 0.01 &&
        Math.abs(targetLift - currentLift) < 0.02

      if (!settled) {
        rafId = window.requestAnimationFrame(animate)
      } else {
        rafId = 0
        if (targetRx === 0 && targetRy === 0 && targetLift === 0) {
          card.style.transform = ''
        }
      }
    }

    const scheduleFrame = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(animate)
      }
    }

    const resetTilt = () => {
      targetRx = 0
      targetRy = 0
      targetLift = 0
      if (sheenRef.current) {
        sheenRef.current.style.opacity = '0'
      }
      scheduleFrame()
    }

    const handlePointerMove = (event: PointerEvent) => {
      if (pauseOnInputFocus) {
        const active = document.activeElement
        if (
          active &&
          card.contains(active) &&
          (active.tagName === 'TEXTAREA' || active.tagName === 'INPUT')
        ) {
          resetTilt()
          return
        }
      }

      const rect = card.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) return

      const normX = (event.clientX - rect.left) / rect.width - 0.5
      const normY = (event.clientY - rect.top) / rect.height - 0.5

      targetRx = -normY * 2 * maxTilt
      targetRy = normX * 2 * maxTilt
      targetLift = -1.5

      if (sheenRef.current) {
        const px = ((event.clientX - rect.left) / rect.width) * 100
        const py = ((event.clientY - rect.top) / rect.height) * 100
        sheenRef.current.style.background = `radial-gradient(360px circle at ${px.toFixed(1)}% ${py.toFixed(1)}%, rgba(255,255,255,0.08), transparent 70%)`
        sheenRef.current.style.opacity = '1'
      }

      scheduleFrame()
    }

    card.addEventListener('pointermove', handlePointerMove, { passive: true })
    card.addEventListener('pointerleave', resetTilt)
    card.addEventListener('focusin', () => {
      if (pauseOnInputFocus) {
        const active = document.activeElement
        if (active && (active.tagName === 'TEXTAREA' || active.tagName === 'INPUT')) {
          resetTilt()
        }
      }
    })

    return () => {
      card.removeEventListener('pointermove', handlePointerMove)
      card.removeEventListener('pointerleave', resetTilt)
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId)
      }
    }
  }, [maxTilt, pauseOnInputFocus])

  return (
    <div
      ref={cardRef}
      style={{ willChange: 'transform' }}
      className={joinClasses('relative', className)}
    >
      <div
        ref={sheenRef}
        aria-hidden="true"
        style={{ opacity: 0 }}
        className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300 ease-out"
      />
      <div className="relative z-10">{children}</div>
    </div>
  )
}
