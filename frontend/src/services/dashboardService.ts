import { api, DEMO, get } from './api'
import type { ActivityEvent, DashboardSummary, HourlyBucket, ReviewStatus, WorkstationTime } from '../types'
import { bucketBy } from '../utils/activity'
import { isoDay } from '../utils/format'

const demo = () => import('./demoData')
const todays = async () => { const d = await demo(); return d.events.filter((e) => d.inRange(e, isoDay(), isoDay())) }

export const getSummary = async (): Promise<DashboardSummary> => {
  if (!DEMO) return get('/dashboard/summary')
  const d = await demo()
  return { total_employees: d.employees.length, present_today: d.employees.filter((e) => e.attendance_status !== 'not_recorded').length,
    active_cameras: d.cameras.filter((c) => c.status === 'online').length, activity_events: (await todays()).length }
}
export const getHourly = async (): Promise<HourlyBucket[]> =>
  DEMO ? bucketBy(await todays(), (e) => `${String(new Date(e.timestamp).getHours()).padStart(2, '0')}:00`)
       : get('/dashboard/analytics', { date: isoDay() })
export const getRecentEvents = async (): Promise<ActivityEvent[]> =>
  DEMO ? (await demo()).events.slice(0, 8) : get('/activities', { limit: 8 })

export const reviewEvent = async (id: string, review_status: ReviewStatus) => {
  if (DEMO) { const e = (await demo()).events.find((x) => x.id === id); if (e) e.review_status = review_status; return }
  await api.patch(`/activities/${encodeURIComponent(id)}/review`, { review_status })
}

export const getWorkstationTime = async (): Promise<WorkstationTime[]> =>
  DEMO ? (await demo()).workstationTime : get('/dashboard/workstation-time', { date: isoDay() })

export const getTodayEvents = async (): Promise<ActivityEvent[]> =>
  DEMO ? todays() : get('/activities', { from: isoDay(), to: isoDay() })
