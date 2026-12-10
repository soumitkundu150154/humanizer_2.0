import type { ReactNode } from 'react'
import { joinClasses } from '../../utils/cn.ts'

interface TiltCardProps {
  children: ReactNode
  className?: string
  maxTilt?: number
  pauseOnInputFocus?: boolean
}

/**
 * Clean container wrapper for glass cards without 3D pointer tilt.
 */
export function TiltCard({ children, className }: TiltCardProps) {
  return <div className={joinClasses('relative', className)}>{children}</div>
}
