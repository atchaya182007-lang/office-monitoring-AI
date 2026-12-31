
import { useEffect } from 'react'
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react'
import type { LucideIcon } from 'lucide-react'

interface KPICardProps {
  label: string
  value: number
  icon: LucideIcon
  onClick?: () => void
}

export default function KPICard({
  label,
  value,
  icon: Icon,
  onClick,
}: KPICardProps) {
  const reduce = useReducedMotion()
  const n = useMotionValue(0)
  const shown = useTransform(n, (v) => Math.round(v).toLocaleString())

  useEffect(() => {
    const c = animate(n, value, {
      duration: reduce ? 0 : 1.1,
      ease: 'easeOut',
    })
    return () => c.stop()
  }, [value, n, reduce])

  const content = (
    <>
      <div className="flex items-center gap-2 text-sm text-muted">
        <Icon size={16} className="text-gold" />
        {label}
      </div>
      <motion.div className="mt-2 font-display text-5xl text-champagne tabular-nums">
        {shown}
      </motion.div>
    </>
  )

  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      className="flex-1 px-6 py-5 text-left cursor-pointer transition-colors hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-gold"
    >
      {content}
    </button>
  ) : (
    <div className="flex-1 px-6 py-5">
      {content}
    </div>
  )
}
