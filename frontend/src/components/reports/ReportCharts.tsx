
import type { ActivityEvent } from '../../types'
import { bucketBy, durationByActivity } from '../../utils/activity'
import { isoDay } from '../../utils/format'
import { WeeklyDuration } from '../dashboard/ActivityChart'
import { Panel } from '../common/ui'

export default function ReportCharts({
  events,
}: {
  events: ActivityEvent[]
}) {
  const week = (e: ActivityEvent) => {
    const d = new Date(e.timestamp)
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7))
    return isoDay(d)
  }

  const weeklyGroups = new Map<string, ActivityEvent[]>()

  events.forEach((event) => {
    const key = week(event)
    const group = weeklyGroups.get(key) ?? []
    group.push(event)
    weeklyGroups.set(key, group)
  })

  const weeklyData = Array.from(weeklyGroups.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([weekStart, weekEvents]) => {
      const row: Record<string, string | number> = {
        week: weekStart,
      }

      durationByActivity(weekEvents).forEach(({ key, seconds }) => {
        row[key] = Number((seconds / 3600).toFixed(2))
      })

      return row as { week: string } & Record<string, string | number>
    })

  const confidence = [
    {
      name: 'High (80%+)',
      color: '#d4af37',
      test: (c: number) => c >= 0.8,
    },
    {
      name: 'Medium (60–79%)',
      color: '#8c6d2f',
      test: (c: number) => c >= 0.6 && c < 0.8,
    },
    {
      name: 'Low (under 60%)',
      color: '#e3a23c',
      test: (c: number) => c < 0.6,
    },
  ].map(({ name, color, test }) => ({
    name,
    color,
    value: events.filter(
      (e) => e.confidence !== null && test(e.confidence)
    ).length,
  }))

  const review = [
    ['unreviewed', '#6a645a'],
    ['confirmed', '#d4af37'],
    ['rejected', '#d9705f'],
  ].map(([status, color]) => ({
    name: status[0].toUpperCase() + status.slice(1),
    color,
    value: events.filter((e) => e.review_status === status).length,
  }))

  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Panel
        title="Weekly Activity Duration"
        className="xl:col-span-2 !border-gold/60"
      >
        <WeeklyDuration data={weeklyData} />
      </Panel>

      <Panel title="Confidence">
        <div className="space-y-3">
          {confidence.map((item) => (
            <div
              key={item.name}
              className="flex items-center justify-between text-sm"
            >
              <span className="flex items-center gap-2">
                <span
                  className="size-3 rounded-sm"
                  style={{ backgroundColor: item.color }}
                />
                {item.name}
              </span>
              <span className="font-semibold tabular-nums">
                {item.value}
              </span>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="Review Status">
        <div className="space-y-3">
          {review.map((item) => (
            <div
              key={item.name}
              className="flex items-center justify-between text-sm"
            >
              <span className="flex items-center gap-2">
                <span
                  className="size-3 rounded-sm"
                  style={{ backgroundColor: item.color }}
                />
                {item.name}
              </span>
              <span className="font-semibold tabular-nums">
                {item.value}
              </span>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  )
}
