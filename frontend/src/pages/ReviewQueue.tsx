
import { useState } from 'react'
import { Check, X, Image as ImageIcon, Clock, Camera } from 'lucide-react'
import { useApi } from '../hooks/useApi'
import { getTodayEvents, reviewEvent } from '../services/dashboardService'
import { Async, PageHeader } from '../components/common/ui'
import { ActivityTag, Confidence } from '../components/common/ui'
import { fmtDateTime } from '../utils/format'
import type { ActivityEvent, ReviewStatus } from '../types'

export default function ReviewQueue() {
  const reviews = useApi(getTodayEvents, [], 30000)
  const [error, setError] = useState('')
  const [reviewingId, setReviewingId] = useState<string | null>(null)

  const pendingReviews =
    reviews.data?.filter(
      (event) =>
       (['Typing', 'Writing', 'Reading_Documents'] as const).includes(event.activity as 'Typing' | 'Writing' | 'Reading_Documents') &&
event.review_status === 'unreviewed'
    ) ?? []

  const handleReview = async (
    id: string,
    status: ReviewStatus
  ) => {
    try {
      setReviewingId(id)
      setError('')

      await reviewEvent(id, status)
      await reviews.reload()
    } catch {
      setError('Review could not be saved. Please try again.')
    } finally {
      setReviewingId(null)
    }
  }

  return (
    <>
      <PageHeader
        title="Review Queue"
        note="Verify workstation interaction events"
      />

      <div className="mb-4 flex items-center justify-between">
        <div>
          <p className="text-sm text-muted">
            Pending workstation interaction reviews
          </p>
        </div>

        <div className="rounded-lg border border-gold/40 px-4 py-2">
          <span className="text-sm text-muted">Pending </span>
          <span className="font-semibold text-champagne tabular-nums">
            {pendingReviews.length}
          </span>
        </div>
      </div>

      {error && (
        <p role="alert" className="mb-4 text-sm text-bad">
          {error}
        </p>
      )}

      <Async state={reviews} empty="No pending reviews available.">
        {(allEvents) => {
          const events = allEvents.filter(
            (event) =>
              (['Typing', 'Writing', 'Reading_Documents'] as const).includes(event.activity as 'Typing' | 'Writing' | 'Reading_Documents') &&
              event.review_status === 'unreviewed'
          )

          if (events.length === 0) {
            return (
              <div className="panel py-16 text-center">
                <Check size={32} className="mx-auto text-good" />
                <p className="mt-3 font-semibold text-champagne">
                  All caught up!
                </p>
                <p className="mt-1 text-sm text-muted">
                  No pending workstation interaction reviews.
                </p>
              </div>
            )
          }

          return (
            <div className="grid gap-4 lg:grid-cols-2">
              {events.map((event: ActivityEvent) => (
                <div
                  key={event.id}
                  className="panel overflow-hidden"
                >
                  <div className="flex items-center justify-between border-b border-line px-4 py-3">
                    <div>
                      <p className="text-xs text-muted">
                        Employee ID
                      </p>
                      <p className="font-semibold text-champagne">
                        {event.employee_id ?? event.person_id}
                      </p>
                    </div>

                    <span className="rounded-full border border-warn/40 px-3 py-1 text-xs text-warn">
                      Pending
                    </span>
                  </div>

                  <div className="p-4">
                    <div className="flex aspect-video flex-col items-center justify-center rounded-lg border border-dashed border-line bg-black/20">
                      <ImageIcon
                        size={36}
                        className="text-muted"
                      />
                      <p className="mt-2 text-sm text-muted">
                        Captured frame preview
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        Available after backend integration
                      </p>
                    </div>

                    <div className="mt-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted">
                          Activity
                        </span>
                        <ActivityTag activity={event.activity} />
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-2 text-sm text-muted">
                          <Camera size={14} />
                          Camera / Zone
                        </span>
                        <span className="text-sm text-right">
                          {event.camera_name} / {event.zone}
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-2 text-sm text-muted">
                          <Clock size={14} />
                          Timestamp
                        </span>
                        <span className="text-sm">
                          {fmtDateTime(event.timestamp)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-sm text-muted">
                          AI Confidence
                        </span>
                        <Confidence value={event.confidence} />
                      </div>
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-3">
                      <button
                        type="button"
                        disabled={reviewingId === event.id}
                        onClick={() =>
                          handleReview(event.id, 'confirmed')
                        }
                        className="btn flex items-center justify-center gap-2 border border-good/40 text-good hover:bg-good/10 disabled:opacity-50"
                      >
                        <Check size={16} />
                        Confirm
                      </button>

                      <button
                        type="button"
                        disabled={reviewingId === event.id}
                        onClick={() =>
                          handleReview(event.id, 'rejected')
                        }
                        className="btn flex items-center justify-center gap-2 border border-bad/40 text-bad hover:bg-bad/10 disabled:opacity-50"
                      >
                        <X size={16} />
                        Reject
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )
        }}
      </Async>
    </>
  )
}
