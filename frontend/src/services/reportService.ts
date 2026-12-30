import { DEMO, get } from './api'
import type { ActivityEvent, ReportFilterValues } from '../types'

export const getReport = async (f: ReportFilterValues): Promise<ActivityEvent[]> => {
  if (!DEMO) return get('/reports', Object.fromEntries(Object.entries(f).filter(([, v]) => v)))
  const d = await import('./demoData')
  return d.events.filter((e) => d.inRange(e, f.from, f.to)
    && (!f.department || e.department === f.department)
    && (!f.employee_id || e.employee_id === f.employee_id)
    && (!f.camera_id || e.camera_id === f.camera_id)
    && (!f.zone || e.zone === f.zone)
    && (!f.activity || e.activity === f.activity))
}
