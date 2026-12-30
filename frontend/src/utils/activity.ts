import type { ActivityEvent, ActivityLabel, HourlyBucket } from '../types'

export const ACTIVITIES: Record<ActivityLabel, { label: string; color: string }> = {
  Typing: { label: 'Typing', color: '#d4af37' },
  Scrolling_Phone: { label: 'Scrolling Phone', color: '#d9705f' },
  Group_Discussion: { label: 'Group Discussion', color: '#7fa08c' },
  Sitting: { label: 'Sitting', color: '#8c6d2f' },
  Standing: { label: 'Standing', color: '#eadba6' },
  Walking: { label: 'Walking', color: '#c2703d' },
  Reading_Documents: { label: 'Reading Documents', color: '#7b8aa8' },
  Writing: { label: 'Writing', color: '#b59fc9' },
  eating: { label: 'Eating', color: '#a8b56a' },
  Phone_Call: { label: 'Phone Call', color: '#5fa8b8' },
  Presentation: { label: 'Presentation', color: '#c97b9a' },
  unknown: { label: 'Unknown', color: '#6a645a' },
}
export const ACTIVITY_KEYS = Object.keys(ACTIVITIES) as ActivityLabel[]

export const LOW_CONFIDENCE = 0.6

export const isUncertain = (e: { activity: ActivityLabel; confidence: number | null }) =>
  e.activity === 'unknown' || e.confidence === null || e.confidence < LOW_CONFIDENCE

export const activityLabel = (a: ActivityLabel | null) =>
  a ? ACTIVITIES[a]?.label ?? 'Unknown' : 'No observation'

export function countByActivity(events: ActivityEvent[]) {
  return ACTIVITY_KEYS.map((key) => ({
    key,
    name: ACTIVITIES[key].label,
    color: ACTIVITIES[key].color,
    value: events.filter((e) => e.activity === key).length,
  }))
}

export function bucketBy(
  events: ActivityEvent[],
  keyOf: (e: ActivityEvent) => string
): HourlyBucket[] {
  const map = new Map<string, HourlyBucket>()

  for (const e of events) {
    const k = keyOf(e)
    const b = map.get(k) ?? { hour: k, counts: {} }
    b.counts[e.activity] = (b.counts[e.activity] ?? 0) + 1
    map.set(k, b)
  }

  return [...map.values()].sort((a, b) => a.hour.localeCompare(b.hour))
}

// Duration estimation: maximum 5 minutes per event.
const MAX_GAP_SEC = 5 * 60

export function formatDuration(seconds: number) {
  if (seconds < 60) return `${Math.round(seconds)}s`

  const minutes = Math.round(seconds / 60)
  const hours = Math.floor(minutes / 60)

  return hours
    ? `${hours}h ${minutes % 60}m`
    : `${minutes}m`
}

export function withDuration(events: ActivityEvent[]) {
  const sorted = [...events].sort(
    (a, b) => Date.parse(a.timestamp) - Date.parse(b.timestamp)
  )

  const nextStart = new Map<string, number>()

  const result: (ActivityEvent & { seconds: number })[] = []

  for (let i = sorted.length - 1; i >= 0; i--) {
    const event = sorted[i]
    const start = Date.parse(event.timestamp)

    let seconds = 0

    if (Number.isFinite(start) && nextStart.has(event.camera_id)) {
      seconds = Math.min(
        Math.max(0, (nextStart.get(event.camera_id)! - start) / 1000),
        MAX_GAP_SEC
      )
    }

    if (Number.isFinite(start)) {
      nextStart.set(event.camera_id, start)
    }

    result.push({
      ...event,
      seconds,
    })
  }

  return result
}

export function durationByActivity(events: ActivityEvent[]) {
  const timed = withDuration(events)

  return ACTIVITY_KEYS.map((key) => ({
    key,
    name: ACTIVITIES[key].label,
    color: ACTIVITIES[key].color,
    seconds: timed
      .filter((event) => event.activity === key)
      .reduce((sum, event) => sum + event.seconds, 0),
  }))
}

const SCREEN_ACTIVITIES: ActivityLabel[] = ['Typing']

function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

function startOfWeek(date: Date) {
  const result = startOfDay(date)
  result.setDate(result.getDate() - ((result.getDay() + 6) % 7))
  return result
}

export function screenTime(events: ActivityEvent[], mode: 'day' | 'week') {
  const bucket = mode === 'day' ? startOfDay : startOfWeek
  const count = mode === 'day' ? 7 : 4
  const step = mode === 'day' ? 1 : 7

  const buckets = Array.from({ length: count }, (_, index) => {
    const date = bucket(new Date())

    date.setDate(date.getDate() - (count - 1 - index) * step)

    const dateLabel = date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
    })

    return {
      key: date.getTime(),
      label: mode === 'day' ? dateLabel : `Week of ${dateLabel}`,
      seconds: 0,
    }
  })

  for (const event of withDuration(events)) {
    if (!SCREEN_ACTIVITIES.includes(event.activity)) continue

    const eventDate = new Date(event.timestamp)

    if (!Number.isFinite(eventDate.getTime())) continue

    const key = bucket(eventDate).getTime()
    const target = buckets.find((item) => item.key === key)

    if (target) {
      target.seconds += event.seconds
    }
  }

  return buckets
}
