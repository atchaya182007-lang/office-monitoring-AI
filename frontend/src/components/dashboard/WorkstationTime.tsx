import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import type { WorkstationTime } from '../../types'

const SHIFT = 8 * 60
const hours = (m: number) => `${(m / 60).toFixed(1)}h`
const parts = [
  { key: 'workstation_minutes', label: 'At workstation', color: '#d4af37' },
  { key: 'idle_minutes', label: 'Idle sitting', color: '#8c6d2f' },
  { key: 'other_minutes', label: 'Other activity', color: '#7b8aa8' },
] as const

export default function WorkstationTimeList({ people }: { people: WorkstationTime[] }) {
  return (
    <>
      <ul className="space-y-3">
        {people.map((p) => {
          // bar never exceeds the 8 hour width, even with overtime
          const scale = Math.max(SHIFT, p.workstation_minutes + p.idle_minutes + p.other_minutes)
          return (
            <li key={p.employee_id} className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <Link to={`/employees/${encodeURIComponent(p.employee_id)}`} className="w-44 truncate text-sm font-semibold text-champagne hover:underline">{p.name}</Link>
              <div className="flex h-3 min-w-40 flex-1 overflow-hidden rounded-sm border border-line bg-ink"
                role="img" aria-label={parts.map((s) => `${s.label} ${hours(p[s.key])}`).join(', ')}>
                {parts.map((s) => (
                  <motion.div key={s.key} title={`${s.label}: ${hours(p[s.key])}`} style={{ background: s.color }}
                    initial={{ width: 0 }} animate={{ width: `${(p[s.key] / scale) * 100}%` }} transition={{ duration: 0.9, ease: 'easeOut' }} />
                ))}
              </div>
              <span className="w-24 text-right font-display text-lg tabular-nums">{hours(p.workstation_minutes)} / 8h</span>
            </li>
          )
        })}
      </ul>
      <div className="mt-4 flex flex-wrap gap-4 text-xs text-muted">
        {parts.map((s) => <span key={s.key} className="flex items-center gap-2"><span className="size-2" style={{ background: s.color }} />{s.label}</span>)}
        <span>Empty part of a bar is time not observed, not absence. Workstation time is not a productivity score.</span>
      </div>
    </>
  )
}
