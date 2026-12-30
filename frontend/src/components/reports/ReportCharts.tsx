import type { ActivityEvent } from '../../types'
import { bucketBy, countByActivity } from '../../utils/activity'
import { isoDay } from '../../utils/format'
import { Distribution, StackedActivity, TotalTrend } from '../dashboard/ActivityChart'
import { Panel } from '../common/ui'

export default function ReportCharts({ events, type }: { events: ActivityEvent[]; type: string }) {
  const day = (e: ActivityEvent) => isoDay(new Date(e.timestamp))
  const week = (e: ActivityEvent) => { const d = new Date(e.timestamp); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return isoDay(d) }
  const unknown = events.filter((e) => e.activity === 'unknown')
  const confidence = [
    { name: 'High (80%+)', color: '#d4af37', test: (c: number) => c >= 0.8 },
    { name: 'Medium (60–79%)', color: '#8c6d2f', test: (c: number) => c >= 0.6 && c < 0.8 },
    { name: 'Low (under 60%)', color: '#e3a23c', test: (c: number) => c < 0.6 },
  ].map(({ name, color, test }) => ({ name, color, value: events.filter((e) => e.confidence !== null && test(e.confidence)).length }))
  const review = [['unreviewed', '#6a645a'], ['confirmed', '#d4af37'], ['rejected', '#d9705f']].map(([s, color]) => ({ name: s[0].toUpperCase() + s.slice(1), color, value: events.filter((e) => e.review_status === s).length }))

  const panels = [
    { id: 'distribution', title: 'Activity distribution', node: <Distribution data={countByActivity(events)} /> },
    { id: 'daily', title: 'Daily trend', node: <TotalTrend data={bucketBy(events, day)} /> },
    { id: 'weekly', title: 'Weekly trend (week starting)', node: <StackedActivity data={bucketBy(events, week)} /> },
    { id: 'department', title: 'Department comparison', node: <StackedActivity data={bucketBy(events, (e) => e.department ?? 'Unassigned')} /> },
    { id: 'employee', title: 'Events by person', node: <StackedActivity data={bucketBy(events, (e) => e.person_id)} /> },
    { id: 'camera', title: 'Camera event summary', node: <StackedActivity data={bucketBy(events, (e) => e.camera_name)} /> },
    { id: 'unknown', title: `Unknown activity by day (${unknown.length})`, node: <TotalTrend data={bucketBy(unknown, day)} /> },
    { id: 'confidence', title: 'Confidence', node: <Distribution data={confidence} /> },
    { id: 'review', title: 'Review status', node: <Distribution data={review} /> },
  ]
  // the chosen report's chart leads, full width
  panels.sort((a, b) => Number(b.id === type) - Number(a.id === type))
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      {panels.map((p, i) => <Panel key={p.id} title={p.title} className={i === 0 ? 'xl:col-span-2 !border-gold/60' : ''}>{p.node}</Panel>)}
    </div>
  )
}
