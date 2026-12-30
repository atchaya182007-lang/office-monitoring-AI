import { useEffect } from 'react'
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react'
import type { LucideIcon } from 'lucide-react'

export default function KPICard({ label, value, icon: Icon }: { label: string; value: number; icon: LucideIcon }) {
  const reduce = useReducedMotion()
  const n = useMotionValue(0)
  const shown = useTransform(n, (v) => Math.round(v).toLocaleString())
  useEffect(() => {
    const c = animate(n, value, { duration: reduce ? 0 : 1.1, ease: 'easeOut' })
    return () => c.stop()
  }, [value, n, reduce])
  return (
    <div className="flex-1 px-6 py-5">
      <div className="flex items-center gap-2 text-sm text-muted"><Icon size={16} className="text-gold" />{label}</div>
      <motion.div className="mt-2 font-display text-5xl text-champagne tabular-nums">{shown}</motion.div>
    </div>
  )
}
