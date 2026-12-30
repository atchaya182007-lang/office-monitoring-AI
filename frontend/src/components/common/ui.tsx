import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { AlertTriangle, Inbox } from 'lucide-react'
import type { ActivityLabel } from '../../types'
import { ACTIVITIES, activityLabel, LOW_CONFIDENCE } from '../../utils/activity'
import { fmtConfidence } from '../../utils/format'

export function PageHeader({ title, note, children }: { title: string; note?: string; children?: ReactNode }) {
  return (
    <div className="mb-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl text-ivory">{title}</h1>
          {note && <p className="mt-1 text-sm text-muted">{note}</p>}
        </div>
        <div className="flex flex-wrap gap-2">{children}</div>
      </div>
      {/* gold rule draws in on each page */}
      <motion.div className="mt-4 h-px origin-left bg-gradient-to-r from-gold via-gold/50 to-transparent"
        initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }} />
    </div>
  )
}

export function Panel({ title, action, children, className = '' }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`panel min-w-0 p-5 ${className}`}>
      {title && <div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-xl text-champagne">{title}</h2>{action}</div>}
      {children}
    </section>
  )
}

export const Empty = ({ text }: { text: string }) => (
  <div className="flex flex-col items-center gap-2 py-10 text-center text-sm text-muted"><Inbox size={22} className="text-gold" />{text}</div>
)

export function Async<T>({ state, children, empty = 'No data for this selection yet.' }: {
  state: { data?: T; error?: string; loading: boolean; reload: () => void }
  children: (data: T) => ReactNode; empty?: string
}) {
  const { data, error, loading, reload } = state
  const errorBox = error && (
    <div role="alert" className="mb-3 flex flex-wrap items-center gap-3 rounded border border-bad/60 px-4 py-3 text-sm">
      <AlertTriangle size={16} className="text-bad" />
      <span>Couldn’t load data: {error}. Check that the backend is running.</span>
      <button className="btn" onClick={reload}>Try again</button>
    </div>
  )
  if (loading) return <div role="status" aria-label="Loading" className="space-y-3 py-4">{[0, 1, 2].map((i) => <div key={i} className="h-6 animate-pulse rounded bg-raised" />)}</div>
  if (data === undefined) return <>{errorBox}</>
  if (Array.isArray(data) && data.length === 0) return <>{errorBox}<Empty text={empty} /></>
  return <>{errorBox}{children(data)}</>
}

export function ActivityTag({ activity }: { activity: ActivityLabel | null }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span className="size-2 rotate-45" style={{ background: activity ? ACTIVITIES[activity]?.color : 'transparent', border: activity ? undefined : '1px solid #a79c80' }} />
      {activityLabel(activity)}
    </span>
  )
}

export function Confidence({ value }: { value: number | null }) {
  const low = value === null || value < LOW_CONFIDENCE
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap tabular-nums ${low ? 'text-warn' : ''}`}>
      {low && <AlertTriangle size={13} />}{fmtConfidence(value)}{low && value !== null && ' low'}
    </span>
  )
}

export function Status({ tone, children }: { tone: 'good' | 'warn' | 'bad' | 'muted'; children: ReactNode }) {
  const color = { good: 'bg-good', warn: 'bg-warn', bad: 'bg-bad', muted: 'bg-muted' }[tone]
  return <span className="inline-flex items-center gap-2 whitespace-nowrap text-sm"><span className={`size-2 rounded-full ${color}`} />{children}</span>
}
export const cameraTone = { online: 'good', offline: 'bad', interrupted: 'warn' } as const
export const cameraText = { online: 'Online', offline: 'Offline', interrupted: 'Connection interrupted' } as const
