import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, X } from 'lucide-react'
import type { ActivityEvent, ReviewStatus } from '../../types'
import { reviewEvent } from '../../services/dashboardService'
import { fmtDateTime } from '../../utils/format'
import { isUncertain } from '../../utils/activity'
import { ActivityTag, Confidence } from './ui'

export default function EventsTable({ events, onReviewed }: { events: ActivityEvent[]; onReviewed: () => void }) {
  const [error, setError] = useState('')
  const review = async (id: string, status: ReviewStatus) => {
    try { await reviewEvent(id, status); setError(''); onReviewed() }
    catch { setError('The review wasn’t saved. Try again.') }
  }
  return (
    <div className="overflow-x-auto">
      {error && <p role="alert" className="mb-2 text-sm text-bad">{error}</p>}
      <table className="table">
        <thead><tr><th>Person ID</th><th>Activity</th><th>Camera and zone</th><th>Time</th><th>Confidence</th><th>Review</th></tr></thead>
        <tbody>
          <AnimatePresence initial={false}>
            {events.map((e) => (
              <motion.tr key={e.id} layout initial={{ opacity: 0, backgroundColor: 'rgba(212,175,55,0.25)' }}
                animate={{ opacity: 1, backgroundColor: 'rgba(212,175,55,0)' }} exit={{ opacity: 0 }} transition={{ duration: 0.8 }}>
                <td className="font-semibold tabular-nums">{e.person_id}</td>
                <td><ActivityTag activity={e.activity} /></td>
                <td>{e.camera_name}<span className="block text-xs text-muted">{e.zone}</span></td>
                <td className="whitespace-nowrap">{fmtDateTime(e.timestamp)}</td>
                <td><Confidence value={e.confidence} /></td>
                <td>
                  {e.review_status === 'unreviewed' && isUncertain(e) ? (
                    <span className="flex items-center gap-1">
                      <span className="mr-1 text-warn">Needs review</span>
                      <button className="btn !p-1" title="Confirm" aria-label="Confirm event" onClick={() => review(e.id, 'confirmed')}><Check size={14} /></button>
                      <button className="btn !p-1" title="Reject" aria-label="Reject event" onClick={() => review(e.id, 'rejected')}><X size={14} /></button>
                    </span>
                  ) : <span className="capitalize text-muted">{e.review_status}</span>}
                </td>
              </motion.tr>
            ))}
          </AnimatePresence>
        </tbody>
      </table>
    </div>
  )
}
